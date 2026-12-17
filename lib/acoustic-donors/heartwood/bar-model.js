// A small, linear Euler–Bernoulli bending model. All dimensions are in SI units.
// Free ends have their natural zero-moment/zero-shear boundary conditions; no
// nodes are pinned. Shear deformation, rotary inertia and radiation are omitted.
export const DEFAULT_PROFILE = Object.freeze([1, 1, 1, 1, 1]);
export const BAR_PRESETS = Object.freeze({
  uniform: DEFAULT_PROFILE,
  shallow: Object.freeze([1.1, .65, .8, 1.05, 1.1]),
  waist: Object.freeze([1.15, .82, .4, .82, 1.15]),
  offset: Object.freeze([1.15, .43, .68, 1.08, 1.15]),
  crown: Object.freeze([.68, .35, 1.5, .35, .35]),
});

const LENGTH = .45, WIDTH = .04, THICKNESS = .012;
const MATERIAL = Object.freeze({ name: 'Idealized wood-like material', youngModulus: 12e9, density: 650 });
const SHAPE_POINTS = 129;
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));

export function sanitizeProfile(input = DEFAULT_PROFILE) {
  return Array.from({ length: 5 }, (_, i) => {
    const value = Array.isArray(input) ? input[i] : undefined;
    return typeof value === 'number' && Number.isFinite(value) ? clamp(value, .35, 1.5) : 1;
  });
}

// C1 smoothstep interpolation is bounded by adjacent handles. Unlike an
// unconstrained cubic spline, it cannot overshoot into zero/negative thickness.
function profileAt(profile, x) {
  const p = clamp(Number.isFinite(x) ? x : .5, 0, 1) * 4;
  const i = Math.min(3, Math.floor(p)), u = p - i;
  const blend = u * u * (3 - 2 * u);
  const a = profile[i], b = profile[i + 1];
  return clamp(a + (b - a) * blend, Math.min(a, b), Math.max(a, b));
}

export function getThickness(profile, x) {
  return THICKNESS * profileAt(sanitizeProfile(profile), x);
}

export function modeAt(mode, x) {
  const values = mode?.shape;
  if (!values?.length) return 0;
  const p = clamp(Number.isFinite(x) ? x : .5, 0, 1) * (values.length - 1);
  const i = Math.min(values.length - 1, Math.floor(p));
  return values[i] + (values[Math.min(i + 1, values.length - 1)] - values[i]) * (p - i);
}

// Eight-point Gauss–Legendre quadrature on [0, 1]. It integrates the smooth
// variable mass and EI within each element rather than freezing EI at its center.
const GAUSS = [
  [.0198550717512319, .0506142681451881], [.101666761293187, .111190517226687],
  [.237233795041836, .156853322938944], [.408282678752175, .181341891689181],
  [.591717321247825, .181341891689181], [.762766204958164, .156853322938944],
  [.898333238706813, .111190517226687], [.980144928248768, .0506142681451881],
];

function hermite(u) {
  return [1 - 3 * u * u + 2 * u * u * u, u - 2 * u * u + u * u * u,
    3 * u * u - 2 * u * u * u, -u * u + u * u * u];
}

function assemble(profile, elements) {
  const n = 2 * (elements + 1), h = LENGTH / elements;
  const K = new Float64Array(n * n), M = new Float64Array(n * n);
  for (let e = 0; e < elements; e++) {
    for (const [u, weight] of GAUSS) {
      const thickness = THICKNESS * profileAt(profile, (e + u) / elements);
      const EI = MATERIAL.youngModulus * WIDTH * thickness ** 3 / 12;
      const linearMass = MATERIAL.density * WIDTH * thickness;
      const N = hermite(u), B = [-6 + 12 * u, -4 + 6 * u, 6 - 12 * u, -2 + 6 * u];
      // DOFs are [displacement, elementLength * rotation]. Scaling the rotation
      // improves conditioning without changing the physical interpolation.
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const index = (2 * e + i) * n + 2 * e + j;
        K[index] += weight * EI / h ** 3 * B[i] * B[j];
        M[index] += weight * linearMass * h * N[i] * N[j];
      }
    }
  }
  return { K, M, n };
}

function cholesky(M, n) {
  const L = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let sum = M[i * n + j];
    for (let k = 0; k < j; k++) sum -= L[i * n + k] * L[j * n + k];
    if (i === j) {
      if (!(sum > 0)) throw new Error('The beam mass matrix is not positive definite.');
      L[i * n + j] = Math.sqrt(sum);
    } else L[i * n + j] = sum / L[j * n + j];
  }
  return L;
}

function standardEigenproblem(K, L, n) {
  const left = new Float64Array(n * n), A = new Float64Array(n * n);
  // left = L^-1 K, followed by A = left L^-T.
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let sum = K[i * n + j];
    for (let k = 0; k < i; k++) sum -= L[i * n + k] * left[k * n + j];
    left[i * n + j] = sum / L[i * n + i];
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    let sum = left[i * n + j];
    for (let k = 0; k < j; k++) sum -= L[j * n + k] * A[i * n + k];
    A[i * n + j] = sum / L[j * n + j];
  }
  // Roundoff in the two triangular solves can differ across the diagonal.
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    A[i * n + j] = A[j * n + i] = (A[i * n + j] + A[j * n + i]) / 2;
  }
  return A;
}

// Cyclic Jacobi rotations for this deliberately small symmetric dense problem.
// No stiffness inverse is taken, so the two physical rigid-body modes are kept.
function jacobi(A, n) {
  const V = new Float64Array(n * n);
  for (let i = 0; i < n; i++) V[i * n + i] = 1;
  let sweeps = 0, converged = false;
  for (; sweeps < 60; sweeps++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += Math.abs(A[p * n + q]);
    if (off === 0) { converged = true; break; }
    const threshold = sweeps < 4 ? .2 * off / (n * n) : 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      const pq = p * n + q, app = A[p * n + p], aqq = A[q * n + q], apq = A[pq];
      const tiny = 100 * Math.abs(apq);
      if (sweeps > 4 && Math.abs(app) + tiny === Math.abs(app) && Math.abs(aqq) + tiny === Math.abs(aqq)) {
        A[pq] = A[q * n + p] = 0;
        continue;
      }
      if (Math.abs(apq) <= threshold) continue;
      const tau = (aqq - app) / (2 * apq);
      const t = tau === 0 ? 1 : Math.sign(tau) / (Math.abs(tau) + Math.hypot(1, tau));
      const c = 1 / Math.sqrt(1 + t * t), s = t * c;
      A[p * n + p] = app - t * apq;
      A[q * n + q] = aqq + t * apq;
      A[pq] = A[q * n + p] = 0;
      for (let k = 0; k < n; k++) {
        if (k !== p && k !== q) {
          const akp = A[k * n + p], akq = A[k * n + q];
          A[k * n + p] = A[p * n + k] = c * akp - s * akq;
          A[k * n + q] = A[q * n + k] = s * akp + c * akq;
        }
        const vkp = V[k * n + p], vkq = V[k * n + q];
        V[k * n + p] = c * vkp - s * vkq;
        V[k * n + q] = s * vkp + c * vkq;
      }
    }
  }
  if (!converged) throw new Error('The beam eigensolver did not converge.');
  return { values: Array.from({ length: n }, (_, i) => A[i * n + i]), V, sweeps };
}

function quadratic(a, matrix, b, n) {
  let sum = 0;
  for (let i = 0; i < n; i++) {
    let row = 0;
    for (let j = 0; j < n; j++) row += matrix[i * n + j] * b[j];
    sum += a[i] * row;
  }
  return sum;
}

function evaluateMode(vector, x, elements) {
  const p = clamp(x, 0, 1) * elements, e = Math.min(elements - 1, Math.floor(p));
  const N = hermite(p - e);
  return N.reduce((sum, value, i) => sum + value * vector[2 * e + i], 0);
}

export function solveBar(input = DEFAULT_PROFILE, { elements = 48, modeCount = 12 } = {}) {
  const profile = sanitizeProfile(input);
  elements = Math.round(clamp(Number.isFinite(elements) ? elements : 48, 16, 96));
  modeCount = Math.round(clamp(Number.isFinite(modeCount) ? modeCount : 12, 1, 24));
  const { K, M, n } = assemble(profile, elements);
  const L = cholesky(M, n);
  const { values, V, sweeps } = jacobi(standardEigenproblem(K, L, n), n);
  const ordered = values.map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value);
  // The free 1D bending body has exactly two rigid motions: translation and
  // rotation. Remove these by their known count, never by an arbitrary Hz cutoff.
  const rigid = ordered.slice(0, 2);
  const elastic = ordered.slice(2, 2 + modeCount);
  if (!(elastic[0]?.value > 0) || rigid.some(entry => Math.abs(entry.value) > elastic[0].value * 1e-5)) {
    throw new Error('The free beam rigid-mode check failed.');
  }
  const vectors = [], masses = [], modes = [];
  let maxRelativeResidual = 0;
  for (const { value, index } of elastic) {
    const vector = new Float64Array(n);
    // Convert y back to the physical generalized coordinates, x = L^-T y.
    for (let i = n - 1; i >= 0; i--) {
      let sum = V[i * n + index];
      for (let j = i + 1; j < n; j++) sum -= L[j * n + i] * vector[j];
      vector[i] = sum / L[i * n + i];
    }
    const shape = Array.from({ length: SHAPE_POINTS }, (_, i) => evaluateMode(vector, i / (SHAPE_POINTS - 1), elements));
    const peak = Math.max(...shape.map(Math.abs));
    // Sign is only a display convention. Excitation and pickup both use shape,
    // so a consistently applied eigenvector sign cannot change the audio.
    const anchor = shape.find(v => Math.abs(v) > peak * 1e-6);
    const scale = (anchor < 0 ? -1 : 1) / peak;
    for (let i = 0; i < n; i++) vector[i] *= scale;
    for (let i = 0; i < shape.length; i++) shape[i] *= scale;
    const modalMass = quadratic(vector, M, vector, n);
    let residual2 = 0, stiffness2 = 0, mass2 = 0;
    for (let i = 0; i < n; i++) {
      let kv = 0, mv = 0;
      for (let j = 0; j < n; j++) { kv += K[i * n + j] * vector[j]; mv += M[i * n + j] * vector[j]; }
      residual2 += (kv - value * mv) ** 2;
      stiffness2 += kv * kv;
      mass2 += (value * mv) ** 2;
    }
    maxRelativeResidual = Math.max(maxRelativeResidual, Math.sqrt(residual2) / (Math.sqrt(stiffness2) + Math.sqrt(mass2)));
    vectors.push(vector); masses.push(modalMass);
    modes.push({ frequency: Math.sqrt(value) / (2 * Math.PI), shape, modalMass });
  }
  let maxMassOrthogonalityError = 0;
  for (let i = 0; i < vectors.length; i++) for (let j = i + 1; j < vectors.length; j++) {
    maxMassOrthogonalityError = Math.max(maxMassOrthogonalityError,
      Math.abs(quadratic(vectors[i], M, vectors[j], n)) / Math.sqrt(masses[i] * masses[j]));
  }
  return {
    profile, frequencies: modes.map(mode => mode.frequency), modes,
    length: LENGTH, width: WIDTH, thickness: THICKNESS, material: { ...MATERIAL },
    diagnostics: {
      model: 'linear free-free Euler–Bernoulli beam', elements, degreesOfFreedom: n,
      retainedModes: modes.length, shapePoints: SHAPE_POINTS, rigidModesRemoved: 2,
      rigidEigenvalues: rigid.map(entry => entry.value), jacobiSweeps: sweeps,
      maxRelativeResidual, maxMassOrthogonalityError,
      approximation: 'Bending only; no shear deformation, rotary inertia, nonlinear contact, or acoustic radiation.',
    },
  };
}

