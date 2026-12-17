# Published audition and repository handoff

- Draft: [PR97 — Counterline: musical placement, repetition and six-part ensemble](https://github.com/CharlesMish/rail-golf/pull/97).
- Branch: `research/musical-placement-sextet-20261130`.
- Base: `research/counterline-score-20261129`, exact `b49daa25a6b3723f19a45b36a4dad8298e3812d8` (PR96, still draft/open).
- Prior owner-played runtime: `b061cd1fe4273e3148c193dce85f8e182ebe3bcc`.
- New pinned runtime: **`93977744500a00643ca6434d55d2b58c0a2ea221`**.
- [Pinned audition](https://397780c0-rail-golf.charlesmish.workers.dev/lab/counterline-placement).
- Workers version: `397780c0-9519-464a-b4b8-4537b037cd16`.
- Workers build: `6f62fa6c-a933-4833-9635-da677ce58286`, success.
- [Hosted CI](https://github.com/CharlesMish/rail-golf/actions/runs/46481411172): success on Node 22.13.0, including lint, TypeScript, production build and the full test suite.
- Main reverified unchanged: `4a2be20984da4e50d7f87f37e59d7d61ff384e2c`.

The hosted page was opened in the browser and displays `Build 9397774450`. It imports the six-part study and starts recorded playback. WebGL remains unavailable in this browser; its notice is explicit. The prior Score route and its published preview are untouched.

The connector-published runtime tree `2ad15aae82e1af95b1a04387ae5e979fd3cbbd11` is exactly equal to the locally verified tree at `a5d53b74492391f3a782f0db9a27bd350c15b02d`; a fresh fetch and full tree diff confirmed equality. The different commit SHA reflects publication metadata, not source differences. Runtime was frozen at local `cf4ac679b190d8dbc80de267e56645456bd7284f`, followed only by director evidence documents. Parallel lane reports name their local commits for audit history; the integrated published commit contains all lane results.

This publication receipt is a documentation-only follow-up to the pinned runtime. Its containing commit is the final handoff HEAD; PR97's body records that exact SHA. No production merge/deployment or changes to prior branch heads were made. PR96 is an unmerged dependency; PR97 targets its branch, not main.

Start with [OWNER-GUIDE.md](OWNER-GUIDE.md). The full [director handoff](DIRECTOR-HANDOFF.md), [independent review](INDEPENDENT-REVIEW.md), [browser audio evidence](BROWSER-VERIFICATION.md) and [verification receipt](VERIFICATION.md) are independently recoverable from this branch.
