/**
 * Client for the optional Best-Tools Cloud (https://cloud.best-tools.app/api/v1).
 * Nothing here runs unless the user signs in. The exam edition never loads a session.
 */
import { useEffect, useState } from 'react';
import { IS_EXAM_EDITION } from '../config/edition';

export const CLOUD_API_BASE: string = (
  typeof __CLOUD_API_BASE__ !== 'undefined' ? __CLOUD_API_BASE__ : 'https://cloud.best-tools.app/api/v1'
).replace(/\/+$/, '');

const SESSION_KEY = 'best-tools-cloud:session';

export interface CloudUser {
  id: string;
  username: string;
  email: string | null;
  displayName: string;
  personalQuotaBytes: number;
  personalUsedBytes: number;
  mustChangePassword: boolean;
  classrooms: { classroomId: string; schoolName: string; classroomName: string; role: string }[];
}

export interface CloudSession {
  accessToken: string;
  refreshToken: string;
  /** epoch ms */
  accessExpiresAt: number;
  user: CloudUser;
}

export interface CloudItemMeta {
  id: string;
  kind: string;
  name: string;
  version: number;
  sizeBytes: number;
  parentId: string | null;
  updatedAt: string;
  deletedAt: string | null;
}

export interface CloudItemFull extends CloudItemMeta {
  contentJson?: unknown;
  contentText?: string | null;
}

export class CloudError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'CloudError';
  }
}

type Listener = (session: CloudSession | null) => void;
const listeners = new Set<Listener>();

function storage(): Storage | null {
  if (IS_EXAM_EDITION || typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadSession(): CloudSession | null {
  const raw = storage()?.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as CloudSession;
    return s && s.refreshToken && s.user ? s : null;
  } catch {
    return null;
  }
}

function saveSession(session: CloudSession | null): void {
  const st = storage();
  if (st) {
    if (session) st.setItem(SESSION_KEY, JSON.stringify(session));
    else st.removeItem(SESSION_KEY);
  }
  listeners.forEach((l) => l(session));
}

export function onSessionChange(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function deviceLabel(): string {
  const tauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
  return tauri ? 'Eren Struktogrammer (Desktop)' : 'Eren Struktogrammer (Web)';
}

async function parseError(res: Response): Promise<CloudError> {
  let body: { error?: { code?: string; message?: string; details?: Record<string, unknown> } } = {};
  try {
    body = await res.json();
  } catch {
    // not JSON
  }
  return new CloudError(res.status, body.error?.code ?? `HTTP_${res.status}`, body.error?.message ?? res.statusText, body.error?.details);
}

async function rawFetch(path: string, init: RequestInit = {}, token?: string): Promise<Response> {
  if (IS_EXAM_EDITION) throw new CloudError(0, 'EXAM', 'Cloud is not available in the exam edition.');
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  try {
    return await fetch(`${CLOUD_API_BASE}${path}`, { ...init, headers });
  } catch {
    throw new CloudError(0, 'OFFLINE', 'No connection to the cloud.');
  }
}

function toSession(resp: { accessToken: string; refreshToken: string; expiresInSecs: number; user: CloudUser }): CloudSession {
  return {
    accessToken: resp.accessToken,
    refreshToken: resp.refreshToken,
    accessExpiresAt: Date.now() + (resp.expiresInSecs - 30) * 1000,
    user: resp.user,
  };
}

async function authCall(path: string, body: unknown): Promise<CloudSession> {
  const res = await rawFetch(path, { method: 'POST', body: JSON.stringify(body) });
  if (!res.ok) throw await parseError(res);
  const session = toSession(await res.json());
  saveSession(session);
  return session;
}

export function login(identifier: string, password: string, schoolSlug?: string): Promise<CloudSession> {
  return authCall('/auth/login', {
    identifier: identifier.trim(),
    password,
    schoolSlug: schoolSlug?.trim() || undefined,
    deviceLabel: deviceLabel(),
  });
}

export function register(username: string, password: string, email: string | undefined, acceptedPrivacy: boolean): Promise<CloudSession> {
  return authCall('/auth/register', {
    username: username.trim(),
    password,
    email: email?.trim() || undefined,
    deviceLabel: deviceLabel(),
    acceptedPrivacy,
  });
}

/** Deletes the account and everything in it for good, then signs out locally. */
export async function deleteAccount(password: string): Promise<void> {
  await cloudRequest('/me', { method: 'DELETE', body: JSON.stringify({ password }) });
  saveSession(null);
}

/** All own data as a ZIP (Art. 20 GDPR). */
export async function exportAccountData(): Promise<Blob> {
  let session = loadSession();
  if (!session) throw new CloudError(401, 'UNAUTHORIZED', 'Not signed in.');
  if (session.accessExpiresAt <= Date.now()) session = await refreshSession(session);
  const res = await rawFetch('/me/export', {}, session.accessToken);
  if (!res.ok) throw await parseError(res);
  return res.blob();
}

/** React hook: the current cloud session, updated on sign-in and sign-out. */
export function useCloudSession(): CloudSession | null {
  const [session, setSession] = useState<CloudSession | null>(() => loadSession());
  useEffect(() => onSessionChange(setSession), []);
  return session;
}

export async function logout(): Promise<void> {
  const s = loadSession();
  saveSession(null);
  if (s) {
    try {
      await rawFetch('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken: s.refreshToken }) });
    } catch {
      // signed out locally anyway
    }
  }
}

/**
 * The server rotates the refresh token on every use, so two tabs refreshing at the same time
 * would sign each other out. A Web Lock lets only one tab refresh; the others then read the
 * fresh session from storage.
 */
async function refreshSession(stale: CloudSession): Promise<CloudSession> {
  const run = async (): Promise<CloudSession> => {
    const current = loadSession();
    if (current && current.refreshToken !== stale.refreshToken && current.accessExpiresAt > Date.now()) {
      return current; // another tab already refreshed
    }
    const token = current?.refreshToken ?? stale.refreshToken;
    const res = await rawFetch('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: token, deviceLabel: deviceLabel() }),
    });
    if (!res.ok) {
      const err = await parseError(res);
      if (res.status === 401) saveSession(null);
      throw err;
    }
    const session = toSession(await res.json());
    saveSession(session);
    return session;
  };
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
  return locks ? locks.request('best-tools-cloud-refresh', run) : run();
}

/** Authenticated request: refreshes the access token once when it has expired. */
export async function cloudRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  let session = loadSession();
  if (!session) throw new CloudError(401, 'UNAUTHORIZED', 'Not signed in.');
  if (session.accessExpiresAt <= Date.now()) session = await refreshSession(session);
  let res = await rawFetch(path, init, session.accessToken);
  if (res.status === 401) {
    session = await refreshSession(session);
    res = await rawFetch(path, init, session.accessToken);
  }
  if (!res.ok) throw await parseError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export async function refreshProfile(): Promise<CloudUser> {
  const user = await cloudRequest<CloudUser>('/me');
  const s = loadSession();
  if (s) saveSession({ ...s, user });
  return user;
}

export function listItems(parentId?: string | null): Promise<CloudItemMeta[]> {
  const q = new URLSearchParams({ scope: 'personal' });
  if (parentId) q.set('parentId', parentId);
  return cloudRequest<CloudItemMeta[]>(`/items?${q.toString()}`);
}

export function getItem(id: string): Promise<CloudItemFull> {
  return cloudRequest<CloudItemFull>(`/items/${encodeURIComponent(id)}`);
}

export function createProjectItem(name: string, contentJson: unknown, parentId?: string | null): Promise<CloudItemFull> {
  return cloudRequest<CloudItemFull>('/items', {
    method: 'POST',
    body: JSON.stringify({ name, kind: 'struktogramm', scope: 'personal', parentId: parentId ?? undefined, contentJson, mimeType: 'application/json' }),
  });
}

/** Without expectedVersion the cloud copy is overwritten. */
export function updateProjectItem(id: string, contentJson: unknown, expectedVersion?: number, name?: string): Promise<CloudItemFull> {
  return cloudRequest<CloudItemFull>(`/items/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify({ contentJson, expectedVersion, name }),
  });
}

export function createFolder(name: string, parentId?: string | null): Promise<CloudItemMeta> {
  return cloudRequest<CloudItemMeta>('/items/folder', {
    method: 'POST',
    body: JSON.stringify({ name, scope: 'personal', parentId: parentId ?? undefined }),
  });
}

export function trashItem(id: string): Promise<unknown> {
  return cloudRequest(`/items/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

/** Cloud item names may not contain slashes and are 1–200 characters long. */
export function cloudSafeName(name: string): string {
  const cleaned = name.replace(/[/\\]+/g, '-').trim().slice(0, 200);
  return cleaned || 'Projekt';
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export async function requestPasswordReset(email: string): Promise<void> {
  const res = await rawFetch('/auth/password-reset', { method: 'POST', body: JSON.stringify({ email: email.trim() }) });
  if (!res.ok) throw await parseError(res);
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await cloudRequest('/auth/password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) });
  await refreshProfile();
}
