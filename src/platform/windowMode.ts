/** How the desktop app shows its main window when it starts (adjustable in the settings). */
export type StartWindowMode = 'fullscreen' | 'maximized' | 'window';

export function startWindowMode(value: unknown): StartWindowMode {
  return value === 'maximized' || value === 'window' ? value : 'fullscreen';
}

/**
 * Applies the mode to the main window. At start-up "window" leaves the window as the system
 * opened it; when the setting is changed it also leaves full screen / maximised.
 */
export async function applyWindowMode(mode: StartWindowMode, atStartup: boolean): Promise<void> {
  if (atStartup && mode === 'window') return;
  const { getCurrentWindow } = await import('@tauri-apps/api/window');
  const main = getCurrentWindow();
  if (mode === 'fullscreen') {
    await main.setFullscreen(true);
    return;
  }
  if (await main.isFullscreen()) {
    await main.setFullscreen(false);
    // macOS animates leaving full screen and ignores maximise requests meanwhile
    await new Promise((resolve) => setTimeout(resolve, 900));
  }
  if (mode === 'maximized') await main.maximize();
  else if (await main.isMaximized()) await main.unmaximize();
}
