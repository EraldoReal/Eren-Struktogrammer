/** After a cloud upload: clear the unsaved marker (★) and tell the user. */
import { useEditorStore } from '../store/editorStore';
import { serializeProject } from '../model/serializer';
import { CloudError, getItem, loadSession, updateProjectItem, type CloudItemFull } from './cloudClient';
import { useCloudLinks } from './cloudLinks';

/** Only clears the marker when nothing was edited while the upload was running. */
export function markCleanIfUnchanged(projectId: string, uploadedContent: string): void {
  useEditorStore.setState((s) => ({
    projects: s.projects.map((p) =>
      p.id === projectId && p.dirty && serializeProject(p) === uploadedContent
        ? { ...p, dirty: false, diagrams: p.diagrams.map((d) => ({ ...d, dirty: false })) }
        : p,
    ),
  }));
}

/** The tab shows the cloud file name, like a file saved on disk (no ★ for that alone). */
export function setProjectName(projectId: string, name: string): void {
  useEditorStore.setState((s) => ({
    projects: s.projects.map((p) => (p.id === projectId && p.name !== name ? { ...p, name } : p)),
  }));
}

export const TOAST_EVENT = 'strukto:toast';

export function announce(message: string): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent<string>(TOAST_EVENT, { detail: message }));
}

/** Link an open project to its cloud file and put the file on the "recent in the cloud" list. */
export function rememberCloudFile(projectId: string, item: Pick<CloudItemFull, 'id' | 'version' | 'name' | 'parentId'>): void {
  const store = useCloudLinks.getState();
  store.setLink(projectId, { itemId: item.id, version: item.version, name: item.name, parentId: item.parentId, lastSyncedAt: new Date().toISOString() });
  const userId = loadSession()?.user.id;
  if (userId) store.addRecent({ itemId: item.id, name: item.name, userId, at: new Date().toISOString() });
}

/**
 * Opens a cloud file by id (recent list, portal links). If it is already open and unchanged
 * in the cloud, only switches to that tab.
 */
export async function openCloudItem(itemId: string, isDe: boolean): Promise<boolean> {
  try {
    const full = await getItem(itemId);
    const editor = useEditorStore.getState();
    const { links } = useCloudLinks.getState();
    const openId = Object.keys(links).find((pid) => links[pid].itemId === itemId && editor.projects.some((p) => p.id === pid));
    if (openId && links[openId].version === full.version) {
      editor.setActiveProject(openId);
      return true;
    }
    // A newer cloud version: an unchanged tab is replaced, a tab with unsaved edits is kept
    // (nothing gets lost) and the cloud version opens next to it.
    const openTab = openId ? editor.projects.find((p) => p.id === openId) : undefined;
    const project = editor.openProjectFromContent(JSON.stringify(full.contentJson));
    setProjectName(project.id, full.name);
    rememberCloudFile(project.id, full);
    if (openTab && openTab.id !== project.id) {
      if (openTab.dirty) {
        useCloudLinks.getState().removeLink(openTab.id);
        setProjectName(openTab.id, `${openTab.name} (${isDe ? 'lokal' : 'local'})`);
        announce(
          isDe
            ? `☁ Neuere Cloud-Version geöffnet – deine ungespeicherten Änderungen liegen im Tab „${openTab.name} (lokal)“`
            : `☁ Opened the newer cloud version – your unsaved changes stay in “${openTab.name} (local)”`,
        );
        return true;
      }
      useEditorStore.getState().closeProject(openTab.id);
      useEditorStore.getState().setActiveProject(project.id);
    }
    announce(isDe ? `☁ „${full.name}“ aus der Cloud geöffnet` : `☁ Opened “${full.name}” from the cloud`);
    return true;
  } catch (err) {
    if (err instanceof CloudError && (err.status === 404 || err.status === 403)) {
      useCloudLinks.getState().removeRecent(itemId);
      announce(isDe ? 'Diese Cloud-Datei gibt es nicht mehr.' : 'This cloud file no longer exists.');
      return false;
    }
    useEditorStore.setState({ lastError: (err as Error).message });
    return false;
  }
}

/** Is the project a cloud file that Ctrl+S should save to the cloud? */
export function isCloudProject(projectId: string): boolean {
  return !!useCloudLinks.getState().links[projectId] && !!loadSession();
}

/**
 * Ctrl+S for a cloud project: uploads straight away, no dialog.
 * Returns 'conflict' when the cloud has a newer version (the caller shows the dialog).
 */
export async function saveToCloudQuietly(projectId: string, isDe: boolean): Promise<'saved' | 'conflict' | 'failed'> {
  const project = useEditorStore.getState().projects.find((p) => p.id === projectId);
  const link = useCloudLinks.getState().links[projectId];
  if (!project || !link) return 'failed';
  const content = serializeProject(project);
  try {
    const item = await updateProjectItem(link.itemId, JSON.parse(content), link.version);
    rememberCloudFile(projectId, item);
    markCleanIfUnchanged(projectId, content);
    announce(isDe ? `☁ In der Cloud gespeichert (Version ${item.version})` : `☁ Saved to the cloud (version ${item.version})`);
    return 'saved';
  } catch (err) {
    if (err instanceof CloudError && err.code === 'VERSION_CONFLICT') return 'conflict';
    const offline = err instanceof CloudError && err.code === 'OFFLINE';
    announce(
      offline
        ? isDe ? 'Cloud nicht erreichbar – nichts verloren, später erneut speichern.' : 'Cloud unreachable – nothing lost, save again later.'
        : isDe ? `Cloud-Speichern fehlgeschlagen: ${(err as Error).message}` : `Saving to the cloud failed: ${(err as Error).message}`,
    );
    return 'failed';
  }
}
