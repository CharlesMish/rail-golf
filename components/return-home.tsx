// A document navigation lets the workshop's beforeunload warning run if a
// storage write failed. A client transition would silently lose page-only work.
export function ReturnHome() {
  // eslint-disable-next-line @next/next/no-html-link-for-pages
  return <a href="/">← Rail Golf</a>;
}
