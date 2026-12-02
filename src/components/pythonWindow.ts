/** Creating, focusing and closing the separate Python window (desktop app only). */
import { PYTHON_WINDOW_LABEL } from '../engine/pythonRun/windowSync.ts';

async function find() {
  const { WebviewWindow } = await import('@tauri-apps/api/webviewWindow');
  return { WebviewWindow, existing: await WebviewWindow.getByLabel(PYTHON_WINDOW_LABEL) };
}

export async function openPythonWindow(): Promise<void> {
  const { WebviewWindow, existing } = await find();
  if (existing) {
    await existing.setFocus();
    return;
  }
  const created = new WebviewWindow(PYTHON_WINDOW_LABEL, {
    url: 'index.html',
    title: 'Python-Editor',
    width: 1000,
    height: 780,
    minWidth: 520,
    minHeight: 420,
    center: true,
  });
  await new Promise<void>((resolve, reject) => {
    void created.once('tauri://created', () => resolve());
    void created.once('tauri://error', (event) => reject(new Error(String(event.payload))));
  });
}

export async function closePythonWindow(): Promise<void> {
  const { existing } = await find();
  await existing?.destroy();
}

/** Calls `onClosed` once the Python window is gone. Returns an unsubscribe function. */
export async function watchPythonWindow(onClosed: () => void): Promise<() => void> {
  const { existing } = await find();
  if (!existing) {
    onClosed();
    return () => undefined;
  }
  return existing.once('tauri://destroyed', () => onClosed());
}
