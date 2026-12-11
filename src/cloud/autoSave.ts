/**
 * Optional cloud autosave. Gentle on the server on purpose:
 * - only projects that are already linked to a cloud file,
 * - waits until nothing has changed for IDLE_MS,
 * - at most one upload per project every MIN_INTERVAL_MS,
 * - nothing is sent when the content is identical to the last upload,
 * - stops for a project on a version conflict and backs off after errors.
 */
import { useEffect } from 'react';
import { create } from 'zustand';
import { useEditorStore } from '../store/editorStore';
import { serializeProject } from '../model/serializer';
import { IS_EXAM_EDITION } from '../config/edition';
import { CloudError, loadSession, updateProjectItem } from './cloudClient';
import { useCloudLinks } from './cloudLinks';
import { markCleanIfUnchanged } from './cloudSaved';

export const IDLE_MS = 10_000;
export const MIN_INTERVAL_MS = 120_000;
const ERROR_BACKOFF_MS = 5 * 60_000;

export type AutoSaveState = 'idle' | 'pending' | 'saving' | 'saved' | 'conflict' | 'error';

export const useAutoSaveStatus = create<{ byProject: Record<string, { state: AutoSaveState; at?: number }> }>(() => ({ byProject: {} }));

function setStatus(projectId: string, state: AutoSaveState) {
  useAutoSaveStatus.setState((s) => ({ byProject: { ...s.byProject, [projectId]: { state, at: Date.now() } } }));
}

interface Track {
  lastSent: string | null;
  lastSentAt: number;
  timer: ReturnType<typeof setTimeout> | null;
  blockedUntil: number;
  stopped: boolean;
  version: number;
}

/** Decides when the next upload may happen; exported for tests. */
export function nextDelay(now: number, lastSentAt: number, blockedUntil: number): number {
  return Math.max(IDLE_MS, lastSentAt + MIN_INTERVAL_MS - now, blockedUntil - now);
}

export function useCloudAutoSave(): void {
  const enabled = useEditorStore((s) => !IS_EXAM_EDITION && !s.appSettings.examMode && (s.appSettings.cloudAutoSave ?? false));

  useEffect(() => {
    if (!enabled) return;
    const tracks = new Map<string, Track>();

    const upload = async (projectId: string) => {
      const track = tracks.get(projectId);
      if (!track) return;
      track.timer = null;
      const project = useEditorStore.getState().projects.find((p) => p.id === projectId);
      const link = useCloudLinks.getState().links[projectId];
      if (!project || !link || !loadSession() || track.stopped) return;
      const content = serializeProject(project);
      if (content === track.lastSent) return setStatus(projectId, 'saved');
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        track.blockedUntil = Date.now() + ERROR_BACKOFF_MS;
        return schedule(projectId);
      }
      setStatus(projectId, 'saving');
      try {
        const item = await updateProjectItem(link.itemId, JSON.parse(content), link.version);
        useCloudLinks.getState().setLink(projectId, { ...link, version: item.version, lastSyncedAt: new Date().toISOString() });
        track.lastSent = content;
        markCleanIfUnchanged(projectId, content);
        track.version = item.version;
        track.lastSentAt = Date.now();
        setStatus(projectId, 'saved');
      } catch (err) {
        if (err instanceof CloudError && err.code === 'VERSION_CONFLICT') {
          track.stopped = true; // the user decides via "In Cloud speichern"
          setStatus(projectId, 'conflict');
        } else {
          track.blockedUntil = Date.now() + ERROR_BACKOFF_MS;
          setStatus(projectId, 'error');
          schedule(projectId);
        }
      }
    };

    const schedule = (projectId: string) => {
      const track = tracks.get(projectId)!;
      if (track.timer) clearTimeout(track.timer);
      track.timer = setTimeout(() => void upload(projectId), nextDelay(Date.now(), track.lastSentAt, track.blockedUntil));
    };

    const onChange = () => {
      const { projects } = useEditorStore.getState();
      const links = useCloudLinks.getState().links;
      for (const project of projects) {
        const link = links[project.id];
        if (!link) continue;
        let track = tracks.get(project.id);
        if (!track) {
          // First sight: whatever is open now counts as the synced state.
          tracks.set(project.id, { lastSent: serializeProject(project), lastSentAt: 0, timer: null, blockedUntil: 0, stopped: false, version: link.version });
          continue;
        }
        if (track.version !== link.version) {
          // Saved or reloaded by hand (also how a conflict gets resolved): that is the new baseline.
          track.version = link.version;
          track.stopped = false;
          track.lastSent = serializeProject(project);
          track.lastSentAt = Date.now();
          continue;
        }
        if (track.stopped || serializeProject(project) === track.lastSent) continue;
        setStatus(project.id, 'pending');
        schedule(project.id);
      }
    };

    // Projects are replaced immutably, so compare references to spot edits.
    let previous = useEditorStore.getState().projects;
    onChange();
    const unsubEditor = useEditorStore.subscribe((state) => {
      if (state.projects === previous) return;
      const changed = state.projects.filter((p) => !previous.includes(p)).length > 0;
      previous = state.projects;
      if (changed) onChange();
    });
    const unsubLinks = useCloudLinks.subscribe(() => onChange());

    return () => {
      unsubEditor();
      unsubLinks();
      tracks.forEach((t) => t.timer && clearTimeout(t.timer));
    };
  }, [enabled]);
}
