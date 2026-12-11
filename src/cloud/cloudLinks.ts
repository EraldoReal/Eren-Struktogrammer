/** Which open project belongs to which cloud file (and which version it was based on). Kept across reloads. */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CloudLink {
  itemId: string;
  version: number;
  name: string;
  parentId: string | null;
  lastSyncedAt: string;
}

export interface RecentCloudFile {
  itemId: string;
  name: string;
  /** recent files belong to the account they came from */
  userId: string;
  at: string;
}

export const RECENT_CLOUD_MAX = 5;

interface CloudLinkState {
  links: Record<string, CloudLink>;
  recent: RecentCloudFile[];
  addRecent: (file: RecentCloudFile) => void;
  removeRecent: (itemId: string) => void;
  setLink: (projectId: string, link: CloudLink) => void;
  removeLink: (projectId: string) => void;
}

export const useCloudLinks = create<CloudLinkState>()(
  persist(
    (set) => ({
      links: {},
      recent: [],
      addRecent: (file) =>
        set((s) => ({ recent: [file, ...s.recent.filter((r) => r.itemId !== file.itemId)].slice(0, RECENT_CLOUD_MAX * 3) })),
      removeRecent: (itemId) => set((s) => ({ recent: s.recent.filter((r) => r.itemId !== itemId) })),
      setLink: (projectId, link) => set((s) => ({ links: { ...s.links, [projectId]: link } })),
      removeLink: (projectId) =>
        set((s) => {
          const { [projectId]: _removed, ...rest } = s.links;
          return { links: rest };
        }),
    }),
    { name: 'best-tools-cloud:links' },
  ),
);
