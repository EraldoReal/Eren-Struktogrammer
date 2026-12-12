// Keep first: takes over browser storage from the old address before any store reads it.
import { leavingOldAddress } from './utils/domainMoveBoot';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import App from './App';
import { PythonWindowApp } from './components/PythonWindowApp';
import { DeskWindowApp } from './components/DeskWindowApp';
import { DESK_WINDOW_LABEL, PYTHON_WINDOW_LABEL } from './engine/pythonRun/windowSync';
import './index.css';

// The desktop app opens the Python editor as a second window that loads this same page.
const windowLabel = (window as { __TAURI_INTERNALS__?: { metadata?: { currentWindow?: { label?: string } } } })
  .__TAURI_INTERNALS__?.metadata?.currentWindow?.label;

if (!leavingOldAddress) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      {windowLabel === PYTHON_WINDOW_LABEL ? <PythonWindowApp /> : windowLabel === DESK_WINDOW_LABEL ? <DeskWindowApp /> : <App />}
    </StrictMode>
  );
}
