/**
 * Where the Python interpreter (Pyodide) comes from.
 *  - desktop app: shipped inside the bundle (`/pyodide/`), fully offline
 *  - website: loaded from the public jsDelivr CDN, only after the user agreed (GDPR Art. 6(1)(a))
 */
import { getPlatformAdapter } from '../../platform/adapter.ts';

export const PYODIDE_VERSION = '0.27.7';
export const PYODIDE_CDN_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
export const PYODIDE_CONSENT_KEY = 'strukto.pyodideConsent';
export const PYODIDE_CONSENT_EVENT = 'strukto:pyodide-consent';

/** The desktop app needs no consent: nothing leaves the device. */
export function needsPyodideConsent(isDesktop = getPlatformAdapter().isDesktop): boolean {
  return !isDesktop;
}

/** Fallback when the browser blocks storage: consent then lasts for this page only. */
let consentInMemory: boolean | null = null;

export function hasPyodideConsent(): boolean {
  try {
    if (consentInMemory !== null) return consentInMemory;
    return window.localStorage.getItem(PYODIDE_CONSENT_KEY) === 'granted';
  } catch {
    return consentInMemory ?? false;
  }
}

export function setPyodideConsent(granted: boolean): void {
  try {
    if (granted) window.localStorage.setItem(PYODIDE_CONSENT_KEY, 'granted');
    else window.localStorage.removeItem(PYODIDE_CONSENT_KEY);
    consentInMemory = null;
  } catch {
    consentInMemory = granted; // storage blocked: consent lasts for this page only
  }
  window.dispatchEvent(new CustomEvent(PYODIDE_CONSENT_EVENT, { detail: granted }));
}

export function pyodideBaseUrl(isDesktop = getPlatformAdapter().isDesktop): string {
  return isDesktop ? new URL('/pyodide/', window.location.href).href : PYODIDE_CDN_URL;
}
