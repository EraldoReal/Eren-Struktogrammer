/** Desktop standard edition: welcome screen after an update, then the offer of a newer release. */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Update } from '@tauri-apps/plugin-updater';
import { IS_EXAM_EDITION } from '../config/edition.ts';
import { CHANGELOG_RELEASES, type ChangelogRelease } from '../data/changelog.ts';
import { getPlatformAdapter } from '../platform/adapter.ts';
import { useEditorStore } from '../store/editorStore.ts';
import { releasesToWelcome, shouldOfferUpdate } from '../utils/releaseNotices.ts';

export function useStartupNotices(settingsLoaded: boolean) {
  const [welcome, setWelcome] = useState<ChangelogRelease[]>([]);
  const [found, setFound] = useState<Update | null>(null);
  const started = useRef(false);

  useEffect(() => {
    // the Exam Edition is offline-only, the website is always current
    if (!settingsLoaded || started.current || IS_EXAM_EDITION || !getPlatformAdapter().isDesktop) return;
    started.current = true;
    const settings = useEditorStore.getState().appSettings;
    setWelcome(releasesToWelcome(settings.lastSeenVersion, __APP_VERSION__, CHANGELOG_RELEASES));
    if (settings.checkUpdatesOnStart === false) return;
    void import('@tauri-apps/plugin-updater')
      .then(({ check }) => check())
      .then((update) => {
        if (update && shouldOfferUpdate(update.version, useEditorStore.getState().appSettings.skippedUpdateVersion)) {
          setFound(update);
        }
      })
      .catch(() => undefined); // offline or GitHub unreachable: stay quiet at start-up
  }, [settingsLoaded]);

  const closeWelcome = useCallback(() => {
    setWelcome([]);
    useEditorStore.getState().updateAppSettings({ lastSeenVersion: __APP_VERSION__ });
  }, []);

  return {
    welcome,
    closeWelcome,
    /** Offered only once the welcome screen is out of the way. */
    offer: welcome.length === 0 ? found : null,
    dismissOffer: () => setFound(null),
    skipOffer: () => {
      if (found) useEditorStore.getState().updateAppSettings({ skippedUpdateVersion: found.version });
      setFound(null);
    },
  };
}
