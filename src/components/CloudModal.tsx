import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, Check, ChevronRight, Cloud, FileText, Folder, FolderPlus, Loader2, RefreshCw, Trash2, X } from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import { serializeProject } from '../model/serializer';
import { useCloudLinks } from '../cloud/cloudLinks';
import { announce, markCleanIfUnchanged, openCloudItem, rememberCloudFile, setProjectName } from '../cloud/cloudSaved';
import {
  changePassword,
  CloudError,
  cloudSafeName,
  createFolder,
  createProjectItem,
  formatBytes,
  getItem,
  listItems,
  loadSession,
  login,
  logout,
  onSessionChange,
  refreshProfile,
  register,
  trashItem,
  updateProjectItem,
  type CloudItemFull,
  type CloudItemMeta,
  type CloudSession,
} from '../cloud/cloudClient';

/** Account page of the cloud portal (delete account, export data). */
const CLOUD_ACCOUNT_URL = 'https://cloud.best-tools.app/#konto';

export type CloudMode = 'open' | 'save' | 'saveAs';

interface Props {
  mode: CloudMode;
  onClose: () => void;
}

type AuthTab = 'login' | 'school' | 'register';

const input =
  'w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500';
const primary =
  'inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer';
const secondary =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-600 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer';

export const CloudModal: React.FC<Props> = ({ mode, onClose }) => {
  const isDe = useEditorStore((s) => s.appSettings.language) === 'de';
  const examMode = useEditorStore((s) => s.appSettings.examMode ?? false);
  const t = (de: string, en: string) => (isDe ? de : en);
  const [session, setSession] = useState<CloudSession | null>(() => loadSession());

  useEffect(() => onSessionChange(setSession), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cloud-title"
        data-testid="cloud-modal"
        onMouseDown={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-5 py-3.5">
          <h2 id="cloud-title" className="flex items-center gap-2 text-base font-semibold">
            <Cloud className="h-4.5 w-4.5 text-blue-600" />
            {!session ? 'Best-Tools Cloud' : mode === 'open' ? t('Aus Cloud öffnen', 'Open from cloud') : t('In Cloud speichern', 'Save to cloud')}
          </h2>
          <button type="button" onClick={onClose} aria-label={t('Schließen', 'Close')} className="rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-4">
          {examMode ? (
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {t('Im Prüfungsmodus ist die Cloud ausgeschaltet.', 'The cloud is switched off in exam mode.')}
            </p>
          ) : session ? (
            <CloudExplorer mode={mode === 'saveAs' ? 'save' : mode} forceDialog={mode === 'saveAs'} session={session} t={t} onClose={onClose} />
          ) : (
            <SignIn t={t} />
          )}
        </div>
      </div>
    </div>
  );
};

type T = (de: string, en: string) => string;

function errorText(err: unknown, t: T): string {
  if (!(err instanceof CloudError)) return t('Unbekannter Fehler.', 'Unknown error.');
  switch (err.code) {
    case 'OFFLINE':
      return t('Keine Verbindung zur Cloud. Lokal speichern funktioniert weiter.', 'No connection to the cloud. Saving locally still works.');
    case 'UNAUTHORIZED':
      return t('Benutzername oder Passwort stimmt nicht.', 'Wrong username or password.');
    case 'RATE_LIMITED':
      return t(`Zu viele Versuche. Bitte ${Math.ceil(Number(err.details?.retryAfterSecs ?? 60) / 60)} Min. warten.`, `Too many attempts. Please wait ${Math.ceil(Number(err.details?.retryAfterSecs ?? 60) / 60)} min.`);
    case 'PERSONAL_QUOTA_EXCEEDED':
      return t('Dein Cloud-Speicher (20 MB) ist voll. Lösche alte Dateien.', 'Your cloud storage (20 MB) is full. Delete old files.');
    case 'SERVER_DISK_GUARD_100GB':
      return t('Uploads sind gerade pausiert. Lokal speichern funktioniert weiter.', 'Uploads are paused right now. Saving locally still works.');
    case 'FILE_TOO_LARGE':
      return t('Das Projekt ist zu groß für die Cloud (max. 25 MB).', 'The project is too large for the cloud (max 25 MB).');
    case 'CONFLICT':
      return t('Benutzername oder E-Mail ist schon vergeben.', 'Username or e-mail is already taken.');
    case 'UNAVAILABLE':
      return t('Diese Funktion ist auf dem Server noch nicht eingerichtet.', 'This feature is not set up on the server yet.');
    default:
      return err.message;
  }
}

const SignIn: React.FC<{ t: T }> = ({ t }) => {
  const [tab, setTab] = useState<AuthTab>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [school, setSchool] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (tab === 'register') await register(identifier, password, email, accepted);
      else await login(identifier, password, tab === 'school' ? school : undefined);
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setBusy(false);
    }
  };

  const tabs: { id: AuthTab; label: string; disabled?: boolean }[] = [
    { id: 'login', label: t('Anmelden', 'Sign in') },
    // Schools, classes and teacher features are switched off for now.
    { id: 'school', label: t('Schul-Login (bald)', 'School login (soon)'), disabled: true },
    { id: 'register', label: t('Registrieren', 'Register') },
  ];

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600 dark:text-slate-300">
        {t(
          'Freiwillig: Speichere Projekte online und öffne sie auf jedem Gerät. Ohne Konto funktioniert alles wie bisher.',
          'Optional: save projects online and open them on any device. Without an account everything works as before.',
        )}
      </p>
      <div role="tablist" className="flex gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
        {tabs.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={tab === x.id}
            disabled={x.disabled}
            title={x.disabled ? t('Funktionen für Schulen sind noch nicht freigeschaltet.', 'School features are not available yet.') : undefined}
            onClick={() => {
              setTab(x.id);
              setError(null);
            }}
            className={`flex-1 rounded-md px-2 py-1.5 text-sm cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${tab === x.id ? 'bg-white dark:bg-slate-700 font-medium shadow-xs' : 'text-slate-600 dark:text-slate-300'}`}
          >
            {x.label}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="space-y-2.5">
        {tab === 'school' && (
          <input className={input} value={school} onChange={(e) => setSchool(e.target.value)} placeholder={t('Schul-Kürzel (z. B. gym-muster)', 'School code (e.g. gym-muster)')} required autoComplete="organization" />
        )}
        <input
          className={input}
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          placeholder={tab === 'login' ? t('Benutzername oder E-Mail', 'Username or e-mail') : t('Benutzername', 'Username')}
          required
          autoComplete="username"
        />
        {tab === 'register' && (
          <input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('E-Mail (freiwillig)', 'E-mail (optional)')} autoComplete="email" />
        )}
        <input
          className={input}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={t('Passwort', 'Password') + (tab === 'register' ? t(' (mind. 8 Zeichen)', ' (min. 8 characters)') : '')}
          minLength={tab === 'register' ? 8 : undefined}
          required
          autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
        />
        {tab === 'register' && (
          <p className="rounded-lg bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
            {t(
              'Merk dir dein Passwort gut: Es gibt kein „Passwort vergessen“. Ist es weg, ist auch das Konto mit allen Dateien weg.',
              'Remember your password: there is no password reset. If you lose it, the account and its files are gone.',
            )}
          </p>
        )}
        {tab === 'register' && (
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" required checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 h-4 w-4 accent-blue-600" data-testid="cloud-accept-privacy" />
            <span>
              {t('Ich habe die ', 'I have read and accept the ')}
              <a href={useEditorStore.getState().appSettings.language === 'de' ? '/datenschutz' : '/en/privacy'} target="_blank" rel="noopener" className="text-blue-700 dark:text-blue-400 underline">
                {t('Datenschutzerklärung', 'privacy policy')}
              </a>
              {t(
                ' gelesen und akzeptiere sie. Ich bin mindestens 16 Jahre alt oder meine Eltern sind einverstanden.',
                '. I am at least 16 years old or have my parents’ consent.',
              )}
            </span>
          </label>
        )}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button type="submit" disabled={busy || (tab === 'register' && !accepted)} className={primary}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {tab === 'register' ? t('Konto anlegen', 'Create account') : t('Anmelden', 'Sign in')}
          </button>

        </div>
      </form>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {t(
          'Die Cloud läuft auf einem Server in Deutschland und ist kein garantiert sicherer Speicher – behalte von wichtigen Projekten eine Kopie auf deinem Gerät. Du kannst dein Konto jederzeit löschen. ',
          'The cloud runs on a server in Germany and is not guaranteed storage – keep a copy of important projects on your device. You can delete your account at any time. ',
        )}
        <a href={useEditorStore.getState().appSettings.language === 'de' ? '/datenschutz' : '/en/privacy'} target="_blank" rel="noopener" className="text-blue-700 dark:text-blue-400 hover:underline">
          {t('Datenschutzerklärung', 'Privacy policy')}
        </a>
      </p>
    </div>
  );
};

interface Conflict {
  itemId: string;
  serverVersion: number;
}

const iconBtn =
  'rounded-md p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none cursor-pointer';

const CloudExplorer: React.FC<{ mode: 'open' | 'save'; forceDialog: boolean; session: CloudSession; t: T; onClose: () => void }> = ({ mode, forceDialog, session, t, onClose }) => {
  const getActiveProject = useEditorStore((s) => s.getActiveProject);
  const openProjectFromContent = useEditorStore((s) => s.openProjectFromContent);
  const activeProjectId = useEditorStore((s) => s.activeProjectId);
  const link = useCloudLinks((s) => s.links[activeProjectId]);
  const root = { id: null as string | null, name: t('Meine Cloud', 'My cloud') };

  const [path, setPath] = useState<{ id: string | null; name: string }[]>([root]);
  const folderId = path[path.length - 1].id;
  const [items, setItems] = useState<CloudItemMeta[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [fileName, setFileName] = useState(() => (mode === 'open' ? '' : link?.name ?? cloudSafeName(getActiveProject().name)));
  const direct = mode === 'save' && !!link && !forceDialog;
  const [busy, setBusy] = useState(direct);
  const [error, setError] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const user = session.user;
  const nameRef = useRef<HTMLInputElement>(null);

  const visible = (items ?? [])
    .filter((i) => (i.kind === 'folder' || i.kind === 'struktogramm') && (i.parentId ?? null) === folderId)
    .sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === 'folder' ? -1 : 1));

  const reload = useCallback(async () => {
    setError(null);
    try {
      setItems(await listItems(folderId));
      void refreshProfile().catch(() => undefined);
    } catch (err) {
      setError(errorText(err, t));
    }
  }, [folderId, t]);

  useEffect(() => {
    setSelected(null);
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folderId]);

  const remember = (projectId: string, item: { id: string; version: number; name: string; parentId: string | null }) =>
    rememberCloudFile(projectId, item);

  const run = async (fn: () => Promise<void>, conflictItem?: string) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (err) {
      if (err instanceof CloudError && err.code === 'VERSION_CONFLICT' && conflictItem) {
        setConflict({ itemId: conflictItem, serverVersion: Number(err.details?.serverVersion ?? 0) });
      } else {
        setError(errorText(err, t));
      }
    } finally {
      setBusy(false);
    }
  };

  // The exact text that gets uploaded, so the ★ is only cleared if nothing changed meanwhile.
  let uploaded = '';
  const projectJson = () => {
    uploaded = serializeProject(getActiveProject());
    return JSON.parse(uploaded) as unknown;
  };

  const finishSave = (item: CloudItemFull) => {
    const projectId = getActiveProject().id;
    remember(projectId, item);
    markCleanIfUnchanged(projectId, uploaded);
    announce(t(`☁ „${item.name}“ in der Cloud gespeichert (Version ${item.version})`, `☁ Saved “${item.name}” to the cloud (version ${item.version})`));
    setSavedNote(t(`„${item.name}“ gespeichert`, `Saved “${item.name}”`));
    setTimeout(onClose, 400);
  };

  /** "Save": the project is already linked to a cloud file, so write straight into it. */
  const quickSave = (overwrite = false) =>
    run(async () => {
      if (!link) return;
      const item = await updateProjectItem(link.itemId, projectJson(), overwrite ? undefined : link.version);
      setConflict(null);
      finishSave(item);
    }, link?.itemId);

  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (direct) void quickSave();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveAs = () =>
    run(async () => {
      const name = cloudSafeName(fileName);
      setProjectName(getActiveProject().id, name);
      const existing = visible.find((i) => i.kind === 'struktogramm' && i.name.toLowerCase() === name.toLowerCase());
      if (existing) {
        if (!window.confirm(t(`„${existing.name}“ ist schon vorhanden. Ersetzen?`, `“${existing.name}” already exists. Replace it?`))) return;
        finishSave(await updateProjectItem(existing.id, projectJson()));
        return;
      }
      finishSave(await createProjectItem(name, projectJson(), folderId));
    });

  const openFile = (item: CloudItemMeta) =>
    run(async () => {
      if (await openCloudItem(item.id, t('de', 'en') === 'de')) onClose();
    });

  const loadCloudVersion = () =>
    run(async () => {
      if (!conflict) return;
      const full = await getItem(conflict.itemId);
      const project = openProjectFromContent(JSON.stringify(full.contentJson));
      remember(project.id, full);
      onClose();
    });

  const enter = (item: CloudItemMeta) => {
    if (item.kind === 'folder') setPath([...path, { id: item.id, name: item.name }]);
    else if (mode === 'open') void openFile(item);
    else {
      setFileName(item.name);
      void saveAs();
    }
  };

  const select = (item: CloudItemMeta) => {
    setSelected(item.id);
    if (item.kind === 'struktogramm') setFileName(item.name);
  };

  const newFolder = () =>
    run(async () => {
      const name = window.prompt(t('Name des neuen Ordners', 'Name of the new folder'), t('Neuer Ordner', 'New folder'));
      if (!name?.trim()) return;
      const folder = await createFolder(cloudSafeName(name), folderId);
      await reload();
      setSelected(folder.id);
    });

  const remove = () => {
    const item = visible.find((i) => i.id === selected);
    if (!item) return;
    void run(async () => {
      if (!window.confirm(t(`„${item.name}“ in den Papierkorb legen?`, `Move “${item.name}” to the trash?`))) return;
      await trashItem(item.id);
      setSelected(null);
      await reload();
    });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const sel = visible.find((i) => i.id === selected);
    if (sel?.kind === 'folder') return enter(sel);
    if (mode === 'save') {
      if (!fileName.trim()) return nameRef.current?.focus();
      return void saveAs();
    }
    const match = sel ?? visible.find((i) => i.kind === 'struktogramm' && i.name.toLowerCase() === fileName.trim().toLowerCase());
    if (match) void openFile(match);
  };

  if (direct && link && !conflict && !error) {
    return (
      <div className="flex items-center gap-2 py-6 text-sm">
        {savedNote ? <Check className="h-4 w-4 text-emerald-600" /> : <Loader2 className="h-4 w-4 animate-spin" />}
        {savedNote ?? t(`Speichere „${link.name}“ …`, `Saving “${link.name}” …`)}
      </div>
    );
  }

  const quota = Math.min(100, (user.personalUsedBytes / Math.max(1, user.personalQuotaBytes)) * 100);
  const canSubmit = mode === 'save' ? !!fileName.trim() : !!selected || !!fileName.trim();

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      {user.mustChangePassword && <div className="mb-3"><ChangePassword t={t} /></div>}

      {conflict && (
        <div role="alert" className="mb-3 space-y-2 rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 p-3 text-sm">
          <p className="font-medium text-amber-900 dark:text-amber-200">
            {t(`„${link?.name}“ wurde inzwischen woanders geändert (Version ${conflict.serverVersion}).`, `“${link?.name}” was changed elsewhere (version ${conflict.serverVersion}).`)}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={loadCloudVersion} className={secondary}>{t('Cloud-Version laden', 'Load cloud version')}</button>
            <button type="button" disabled={busy} onClick={() => quickSave(true)} className={secondary}>{t('Trotzdem überschreiben', 'Overwrite anyway')}</button>
            <button type="button" disabled={busy} onClick={() => { setConflict(null); setFileName(`${link?.name ?? 'Projekt'} (Kopie)`); }} className={secondary}>{t('Unter neuem Namen speichern', 'Save under a new name')}</button>
          </div>
        </div>
      )}

      {/* Address bar */}
      <div className="flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-1.5 py-1">
        <button type="button" className={iconBtn} disabled={path.length < 2} onClick={() => setPath(path.slice(0, -1))} title={t('Übergeordneter Ordner', 'Up one level')}>
          <ArrowUp className="h-4 w-4" />
        </button>
        <nav className="flex min-w-0 flex-1 items-center gap-0.5 overflow-hidden text-sm">
          <Cloud className="mx-1 h-4 w-4 shrink-0 text-blue-600" />
          {path.map((p, i) => (
            <React.Fragment key={p.id ?? 'root'}>
              {i > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
              <button type="button" onClick={() => setPath(path.slice(0, i + 1))} className="truncate rounded px-1 py-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                {p.name}
              </button>
            </React.Fragment>
          ))}
        </nav>
        <button type="button" className={iconBtn} onClick={newFolder} title={t('Neuer Ordner', 'New folder')}><FolderPlus className="h-4 w-4" /></button>
        <button type="button" className={iconBtn} onClick={remove} disabled={!selected} title={t('Löschen', 'Delete')}><Trash2 className="h-4 w-4" /></button>
        <button type="button" className={iconBtn} onClick={() => void reload()} title={t('Aktualisieren', 'Refresh')}><RefreshCw className="h-4 w-4" /></button>
      </div>

      {/* File list */}
      <div className="mt-2 min-h-56 flex-1 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700" data-testid="cloud-files" onClick={(e) => e.target === e.currentTarget && setSelected(null)}>
        <div className="sticky top-0 grid grid-cols-[1fr_7rem_4.5rem] gap-2 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs text-slate-500 dark:text-slate-400">
          <span>{t('Name', 'Name')}</span>
          <span>{t('Geändert', 'Modified')}</span>
          <span className="text-right">{t('Größe', 'Size')}</span>
        </div>
        {items === null ? (
          <div className="flex items-center gap-2 px-3 py-6 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> {t('Lädt…', 'Loading…')}</div>
        ) : visible.length === 0 ? (
          <p className="px-3 py-8 text-center text-sm text-slate-500">{t('Dieser Ordner ist leer.', 'This folder is empty.')}</p>
        ) : (
          <ul role="listbox" aria-label={path[path.length - 1].name}>
            {visible.map((item) => (
              <li
                key={item.id}
                role="option"
                aria-selected={selected === item.id}
                tabIndex={0}
                data-kind={item.kind}
                onClick={() => select(item)}
                onDoubleClick={() => enter(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    enter(item);
                  }
                }}
                className={`grid cursor-default select-none grid-cols-[1fr_7rem_4.5rem] items-center gap-2 px-3 py-1.5 text-sm outline-none ${selected === item.id ? 'bg-blue-100 dark:bg-blue-900/50' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'} focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {item.kind === 'folder' ? <Folder className="h-4 w-4 shrink-0 fill-amber-300 text-amber-500" /> : <FileText className="h-4 w-4 shrink-0 text-blue-600" />}
                  <span className="truncate">{item.name}</span>
                </span>
                <span className="text-xs text-slate-500">{new Date(item.updatedAt).toLocaleDateString()}</span>
                <span className="text-right text-xs text-slate-500">{item.kind === 'folder' ? '' : formatBytes(item.sizeBytes)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}

      {/* File name + actions */}
      <div className="mt-3 flex items-center gap-2">
        <label htmlFor="cloud-file-name" className="shrink-0 text-sm text-slate-600 dark:text-slate-300">{t('Dateiname:', 'File name:')}</label>
        <input id="cloud-file-name" ref={nameRef} className={input} value={fileName} onChange={(e) => { setFileName(e.target.value); setSelected(null); }} autoFocus={mode === 'save'} data-testid="cloud-file-name" />
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="min-w-0 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span className="truncate">{user.displayName}</span>·
            <button type="button" onClick={() => void logout()} className="hover:underline cursor-pointer">{t('Abmelden', 'Sign out')}</button>·
            <a href={CLOUD_ACCOUNT_URL} target="_blank" rel="noopener" className="hover:underline" data-testid="cloud-account" title={t('Konto löschen, Daten exportieren – im Cloud-Portal', 'Delete account, export data – in the cloud portal')}>{t('Konto', 'Account')} ↗</a>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <div className="h-1 w-24 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"><div className={`h-full ${quota > 90 ? 'bg-red-500' : 'bg-blue-600'}`} style={{ width: `${quota}%` }} /></div>
            {formatBytes(user.personalUsedBytes)} / {formatBytes(user.personalQuotaBytes)}
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <button type="button" onClick={onClose} className={secondary}>{t('Abbrechen', 'Cancel')}</button>
          <button type="submit" disabled={busy || !canSubmit} className={primary} data-testid="cloud-submit">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'save' ? t('Speichern', 'Save') : t('Öffnen', 'Open')}
          </button>
        </div>
      </div>
      {savedNote && <p className="mt-2 flex items-center gap-1.5 text-sm text-emerald-700"><Check className="h-4 w-4" /> {savedNote}</p>}
    </form>
  );
};

const ChangePassword: React.FC<{ t: T }> = ({ t }) => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await changePassword(current, next);
    } catch (err) {
      setError(errorText(err, t));
    }
  };
  return (
    <form onSubmit={submit} className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 p-3">
      <p className="text-sm font-medium text-amber-900 dark:text-amber-200">{t('Bitte lege ein eigenes Passwort fest.', 'Please set your own password.')}</p>
      <input className={input} type="password" value={current} onChange={(e) => setCurrent(e.target.value)} placeholder={t('Aktuelles Passwort', 'Current password')} required autoComplete="current-password" />
      <input className={input} type="password" value={next} onChange={(e) => setNext(e.target.value)} placeholder={t('Neues Passwort (mind. 8 Zeichen)', 'New password (min. 8 characters)')} minLength={8} required autoComplete="new-password" />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="submit" className={primary}>{t('Passwort speichern', 'Save password')}</button>
    </form>
  );
};
