/** Must be the first import of main.tsx: stores read browser storage as soon as they are loaded. */
import { acceptMove, buildMoveUrl, OLD_HOST } from './domainMove';

function run(): boolean {
  if (typeof window === 'undefined') return false;
  const { location } = window;
  let storage: Storage | null = null;
  try {
    storage = window.localStorage;
  } catch {
    // storage blocked
  }
  if (location.hostname === OLD_HOST) {
    location.replace(buildMoveUrl(location, storage));
    return true;
  }
  if (storage && acceptMove(location.hash, document.referrer, storage)) {
    window.history.replaceState(null, '', location.pathname + location.search);
  }
  return false;
}

/** True while the browser is leaving for the new address – nothing should be rendered then. */
export const leavingOldAddress = run();
