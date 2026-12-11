import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cloudRequest, cloudSafeName, CloudError, loadSession, login, logout, updateProjectItem } from './cloudClient';

const store = new Map<string, string>();
const user = { id: 'u1', username: 'anna', email: null, displayName: 'Anna', personalQuotaBytes: 20, personalUsedBytes: 0, mustChangePassword: false, classrooms: [] };
const auth = (access: string, refresh: string) => ({ accessToken: access, refreshToken: refresh, expiresInSecs: 900, user });
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

beforeEach(() => {
  store.clear();
  vi.stubGlobal('window', {
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) },
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('cloud client', () => {
  it('keeps the session after signing in and forgets it after signing out', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(json(200, auth('a1', 'r1'))).mockResolvedValue(json(200, { ok: true }));
    vi.stubGlobal('fetch', fetchMock);
    await login('anna', 'geheim123');
    expect(loadSession()?.user.displayName).toBe('Anna');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).identifier).toBe('anna');
    await logout();
    expect(loadSession()).toBeNull();
  });

  it('refreshes once on 401 and stores the rotated refresh token', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json(200, auth('old', 'r1')))
      .mockResolvedValueOnce(json(401, { error: { code: 'UNAUTHORIZED', message: 'expired' } }))
      .mockResolvedValueOnce(json(200, auth('new', 'r2')))
      .mockResolvedValueOnce(json(200, [{ id: 'i1' }]));
    vi.stubGlobal('fetch', fetchMock);
    await login('anna', 'geheim123');
    const items = await cloudRequest<unknown[]>('/items');
    expect(items).toHaveLength(1);
    expect(fetchMock.mock.calls[3][1].headers.get('Authorization')).toBe('Bearer new');
    expect(loadSession()?.refreshToken).toBe('r2');
  });

  it('signs out when the refresh token is no longer valid', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json(200, auth('old', 'r1')))
      .mockResolvedValueOnce(json(401, { error: { code: 'UNAUTHORIZED', message: 'x' } }))
      .mockResolvedValueOnce(json(401, { error: { code: 'UNAUTHORIZED', message: 'revoked' } }));
    vi.stubGlobal('fetch', fetchMock);
    await login('anna', 'geheim123');
    await expect(cloudRequest('/items')).rejects.toBeInstanceOf(CloudError);
    expect(loadSession()).toBeNull();
  });

  it('reports a version conflict with the server version', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json(200, auth('a', 'r')))
      .mockResolvedValueOnce(json(409, { error: { code: 'VERSION_CONFLICT', message: 'newer', details: { serverVersion: 7 } } }));
    vi.stubGlobal('fetch', fetchMock);
    await login('anna', 'geheim123');
    const err = await updateProjectItem('i1', {}, 3).catch((e) => e);
    expect(err.code).toBe('VERSION_CONFLICT');
    expect(err.details.serverVersion).toBe(7);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).expectedVersion).toBe(3);
  });

  it('reports a missing connection instead of throwing a raw network error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const err = await login('anna', 'x').catch((e) => e);
    expect(err.code).toBe('OFFLINE');
  });

  it('makes names the cloud accepts', () => {
    expect(cloudSafeName('Klasse 10/a\\b')).toBe('Klasse 10-a-b');
    expect(cloudSafeName('   ')).toBe('Projekt');
  });
});
