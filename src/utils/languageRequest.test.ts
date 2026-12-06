import { afterEach, describe, expect, it, vi } from 'vitest';
import { canSendLanguageRequest, languageRequestTitle, submitLanguageRequest } from './languageRequest';

afterEach(() => vi.unstubAllGlobals());

describe('language request', () => {
  it('needs a language', () => {
    expect(canSendLanguageRequest('')).toBe(false);
    expect(canSendLanguageRequest(' a ')).toBe(false);
    expect(canSendLanguageRequest('Español')).toBe(true);
  });

  it('collects the wishes under one title', () => {
    expect(languageRequestTitle('  Español  ')).toBe('[Language] Español');
    expect(languageRequestTitle('x'.repeat(200))).toHaveLength('[Language] '.length + 60);
  });

  it('sends an idea with the language, the note and no structogram', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 201, json: async () => ({ id: 7 }) });
    vi.stubGlobal('fetch', fetchMock);
    const result = await submitLanguageRequest({ language: 'Français', note: 'Je suis prof de NSI', contact: '', honeypot: '' }, 'en', false);
    expect(result).toEqual({ id: 7 });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body).toMatchObject({ app: 'strukto', type: 'idea', title: '[Language] Français', description: 'Je suis prof de NSI', website: '' });
    expect(body.attachment).toBeUndefined();
    expect(Object.keys(body.diagnostics)).toEqual(expect.arrayContaining(['version', 'platform', 'language']));
  });

  it('falls back to the language as description', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 201, json: async () => ({}) });
    vi.stubGlobal('fetch', fetchMock);
    await submitLanguageRequest({ language: 'Polski', note: '  ', contact: ' a@b.c ', honeypot: '' }, 'de', false);
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.description).toBe('Polski');
    expect(body.contact).toBe('a@b.c');
  });

  it('reports a failing server in the language of the app', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 429, json: async () => ({}) }));
    await expect(submitLanguageRequest({ language: 'Polski', note: '', contact: '', honeypot: '' }, 'en', false)).rejects.toThrow(/Too many/);
  });
});
