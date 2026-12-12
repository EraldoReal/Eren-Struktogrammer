/** Creating, focusing and closing the separate desk-check window (desktop app only). */
import { DESK_WINDOW_LABEL } from '../engine/pythonRun/windowSync.ts';

async function find() {
  const { WebviewWindow } = await import('@tauri-apps/api/webviewWindow');
  return { WebviewWindow, existing: await WebviewWindow.getByLabel(DESK_WINDOW_LABEL) };
}

export async function openDeskWindow(title: string): Promise<void> {
  const { WebviewWindow, existing } = await find();
  if (existing) {
    await existing.setFocus();
    return;
  }
  const created = new WebviewWindow(DESK_WINDOW_LABEL, {
    url: 'index.html',
    title,
    width: 900,
    height: 720,
    minWidth: 420,
    minHeight: 360,
    center: true,
  });
  await new Promise<void>((resolve, reject) => {
    void created.once('tauri://created', () => resolve());
    void created.once('tauri://error', (event) => reject(new Error(String(event.payload))));
  });
}

export async function closeDeskWindow(): Promise<void> {
  const { existing } = await find();
  await existing?.destroy();
}

/** Calls `onClosed` once the window is gone. Returns an unsubscribe function. */
export async function watchDeskWindow(onClosed: () => void): Promise<() => void> {
  const { existing } = await find();
  if (!existing) {
    onClosed();
    return () => undefined;
  }
  return existing.once('tauri://destroyed', () => onClosed());
}
