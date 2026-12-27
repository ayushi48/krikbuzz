// The site's main navigation, shared by the landing page, the live match page and the Match Centre.
// Home is the live match page. "/live" is outside the Match Centre's own routes, so it must be a normal <a>, not a router link.
export const HOME = '/live';
export const NAV = [[HOME, 'Home'], ['/scores', 'Live Scores'], ['/schedule', 'Schedule'], ['/matches', 'Matches'], ['/teams', 'Teams'], ['/rankings', 'Rankings']];
export const MORE = [['/series', 'Series'], ['/points', 'Points'], ['/stats', 'Stats']];

// Click on Home. The landing page is put into the browser's history first, so Back from the live match opens the landing page.
export function goHome(e) {
  if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; // opening in a new tab
  if (location.pathname === HOME) { e.preventDefault(); window.scrollTo({ top: 0 }); return; }
  if (location.pathname === '/') return; // Back already leads to the landing page
  e.preventDefault();
  history.pushState(null, '', '/'); location.assign(HOME);
}
// goHome gives one loaded page two addresses in the history. When Back or Forward crosses between them, load the right page.
export function fixBack(isLanding) {
  const wrong = () => (location.pathname === '/') !== isLanding;
  addEventListener('pageshow', (e) => { if (e.persisted && wrong()) location.reload(); });
  addEventListener('popstate', (e) => { if (wrong()) { e.stopImmediatePropagation(); location.reload(); } });
}
