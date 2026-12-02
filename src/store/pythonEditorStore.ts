/** Layout of the Python editor sidebar and the separate code buffer used in Exam Mode. */
import { create } from 'zustand';

export const PYTHON_EDITOR_STORAGE_KEY = 'strukto.pythonEditor';
export const MIN_EDITOR_WIDTH = 320;
export const MAX_EDITOR_WIDTH = 2000;
export const MIN_CONSOLE_HEIGHT = 120;
export const MAX_CONSOLE_HEIGHT = 700;
const MAX_CODE_CHARS = 500_000;

export interface ExamBuffer {
  code: string;
  /** When this exam session started (shown in the editor, so a supervisor can check it). */
  startedAt: number | null;
  /** Projects in which was typed during this exam – they always carry the latest buffer. */
  projects: string[];
}

interface Persisted {
  pythonFirst: boolean;
  width: number;
  consoleHeight: number;
  exam: ExamBuffer;
}

export interface PythonEditorState extends Persisted {
  setWidth(width: number): void;
  setConsoleHeight(height: number): void;
  swapSides(): void;
  /** Empties the exam buffer – called whenever Exam Mode gets switched on. */
  startExam(now?: number): void;
  setExamCode(code: string, projectId: string): void;
}

const clamp = (value: unknown, min: number, max: number, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;

export function readPersisted(raw: string | null): Persisted {
  let data: Partial<Persisted> = {};
  try {
    data = (JSON.parse(raw ?? '{}') as Partial<Persisted> | null) ?? {};
  } catch {
    // damaged storage: start with defaults
  }
  const code = typeof data.exam?.code === 'string' ? data.exam.code.slice(0, MAX_CODE_CHARS) : '';
  return {
    pythonFirst: data.pythonFirst === true,
    width: clamp(data.width, MIN_EDITOR_WIDTH, MAX_EDITOR_WIDTH, 560),
    consoleHeight: clamp(data.consoleHeight, MIN_CONSOLE_HEIGHT, MAX_CONSOLE_HEIGHT, 240),
    exam: {
      code,
      startedAt: typeof data.exam?.startedAt === 'number' ? data.exam.startedAt : null,
      projects: Array.isArray(data.exam?.projects) ? data.exam.projects.filter((id) => typeof id === 'string') : [],
    },
  };
}

function load(): Persisted {
  try {
    return readPersisted(globalThis.localStorage?.getItem(PYTHON_EDITOR_STORAGE_KEY) ?? null);
  } catch {
    return readPersisted(null);
  }
}

export const usePythonEditorStore = create<PythonEditorState>()((set) => ({
  ...load(),
  setWidth: (width) => set((s) => ({ width: clamp(width, MIN_EDITOR_WIDTH, MAX_EDITOR_WIDTH, s.width) })),
  setConsoleHeight: (height) =>
    set((s) => ({ consoleHeight: clamp(height, MIN_CONSOLE_HEIGHT, MAX_CONSOLE_HEIGHT, s.consoleHeight) })),
  swapSides: () => set((s) => ({ pythonFirst: !s.pythonFirst })),
  startExam: (now = Date.now()) => set({ exam: { code: '', startedAt: now, projects: [] } }),
  setExamCode: (code, projectId) =>
    set((s) => ({
      exam: {
        code: code.slice(0, MAX_CODE_CHARS),
        startedAt: s.exam.startedAt ?? Date.now(),
        projects: s.exam.projects.includes(projectId) ? s.exam.projects : [...s.exam.projects, projectId],
      },
    })),
}));

usePythonEditorStore.subscribe(({ pythonFirst, width, consoleHeight, exam }) => {
  try {
    globalThis.localStorage?.setItem(
      PYTHON_EDITOR_STORAGE_KEY,
      JSON.stringify({ pythonFirst, width, consoleHeight, exam }),
    );
  } catch {
    // storage unavailable: the buffer then only lives as long as the app
  }
});

/**
 * The project as it has to look with the current exam buffer: projects that were worked on get the
 * latest text (also when it was deleted), others only get it if they carry no exam code of their own.
 */
export function withExamCode<T extends { id: string; examPythonCode?: string }>(project: T, exam: ExamBuffer): T {
  const workedOn = exam.projects.includes(project.id);
  if (!workedOn && (project.examPythonCode || !exam.code)) return project;
  if ((project.examPythonCode ?? '') === exam.code) return project;
  const { examPythonCode: _previous, ...rest } = project;
  return (exam.code ? { ...rest, examPythonCode: exam.code } : rest) as T;
}
