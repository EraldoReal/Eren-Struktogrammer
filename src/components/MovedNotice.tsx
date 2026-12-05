import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { isTauriEnvironment } from '../platform/adapter';
import { useEditorStore } from '../store/editorStore';
import { isMovedNoticeActive, MOVED_NOTICE_DISMISSED_KEY, MOVED_NOTICE_EXPIRES_AT } from '../utils/movedNotice';

function wasDismissed(): boolean {
  try {
    return window.localStorage.getItem(MOVED_NOTICE_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

/** Web only: tells visitors about the new address for a few days, then disappears by itself. */
export const MovedNotice: React.FC = () => {
  const isDe = useEditorStore((s) => s.appSettings.language) === 'de';
  const [visible, setVisible] = useState(() => isMovedNoticeActive(Date.now(), wasDismissed()));

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => setVisible(false), MOVED_NOTICE_EXPIRES_AT - Date.now());
    return () => window.clearTimeout(timer);
  }, [visible]);

  if (!visible || isTauriEnvironment()) return null;

  const dismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(MOVED_NOTICE_DISMISSED_KEY, '1');
    } catch {
      // storage blocked: the notice comes back on the next visit
    }
  };

  return (
    <div role="status" className="no-print print:hidden shrink-0 flex items-center gap-2 bg-blue-600 px-3 py-1.5 text-[0.8125rem] leading-[1.125rem] text-white">
      <p className="flex-1 text-center">
        {isDe ? 'Wir sind auf ' : 'We have moved to '}
        <strong className="font-semibold">struktogrammer.dev</strong>
        {isDe ? ' umgezogen. Bitte aktualisiere dein Lesezeichen.' : '. Please update your bookmark.'}
      </p>
      <button
        type="button"
        onClick={dismiss}
        aria-label={isDe ? 'Hinweis schließen' : 'Dismiss notice'}
        className="shrink-0 rounded p-1 hover:bg-white/20 cursor-pointer"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};
