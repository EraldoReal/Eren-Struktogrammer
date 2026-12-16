export type NodeType =
  | 'sequence'
  | 'subroutine'
  | 'if'
  | 'switch'
  | 'while'
  | 'doWhile'
  | 'for';

export interface NodeStyle {
  backgroundColor?: string;
  textColor?: string;
  borderColor?: string;
  fontFamily?: string;
  fontSize?: number;
}

export interface BaseNode {
  id: string;
  type: NodeType;
  text: string;
  style?: NodeStyle;
}

export interface SequenceNode extends BaseNode {
  type: 'sequence';
}

export interface SubroutineNode extends BaseNode {
  type: 'subroutine';
}

export interface IfNode extends BaseNode {
  type: 'if';
  trueLabel: string;
  falseLabel: string;
  thenBranch: DiagramNode[];
  elseBranch: DiagramNode[];
}

export interface SwitchCase {
  id: string;
  label: string;
  body: DiagramNode[];
}

export interface SwitchNode extends BaseNode {
  type: 'switch';
  cases: SwitchCase[];
  hasDefault: boolean;
  defaultLabel: string;
  defaultBranch: DiagramNode[];
}

export interface WhileNode extends BaseNode {
  type: 'while';
  body: DiagramNode[];
}

export interface DoWhileNode extends BaseNode {
  type: 'doWhile';
  body: DiagramNode[];
}

export interface ForNode extends BaseNode {
  type: 'for';
  body: DiagramNode[];
}

export type DiagramNode =
  | SequenceNode
  | SubroutineNode
  | IfNode
  | SwitchNode
  | WhileNode
  | DoWhileNode
  | ForNode;

export interface DiagramStyle {
  backgroundColor: string;
  textColor: string;
  borderColor: string;
  fontFamily: string;
  fontSize: number;
  lineWidth: number;
  paddingX: number;
  paddingY: number;
}

export interface StruktogrammDocument {
  id: string;
  name: string;
  parameterList?: string;
  nodes: DiagramNode[];
  style?: Partial<DiagramStyle>;
  // 2D-Fensterposition auf der freien Arbeitsfläche
  x: number;
  y: number;
  width?: number;
  zIndex: number;
  minimized?: boolean;
  filePath?: string;
  dirty?: boolean;
}

export interface PrintSettings {
  pageFormat: 'A4' | 'A3' | 'Letter';
  orientation: 'portrait' | 'landscape';
  marginMm: number;
  scaleToFit: boolean;
  headerText: string;
  footerText: string;
  showPageNumbers: boolean;
}

export interface ProjectDocument {
  id: string;
  name: string;
  diagrams: StruktogrammDocument[];
  activeDiagramId: string | null;
  zoom: number;
  panX: number;
  panY: number;
  globalStyle: DiagramStyle;
  printSettings: PrintSettings;
  filePath?: string;
  dirty?: boolean;
  /** Source of the built-in Python editor. Not part of the diagram undo history. */
  pythonCode?: string;
  /** What was written in the Python editor during Exam Mode (filled when saving). */
  examPythonCode?: string;
  /** Source of the Java editor (file Main.java). Like pythonCode, not part of the undo history. */
  javaCode?: string;
  /** Code of the free JavaScript editor (kept with the project, like javaCode) */
  javascriptCode?: string;
  /** Code of the C# editor (Program.cs), kept with the project like javaCode */
  csharpCode?: string;
  /** The task a teacher gave (shown when the project is opened). Not part of the undo history. */
  taskText?: string;
  /** Who gave the task (free text, e.g. "Frau Meier, 10b"). */
  taskAuthor?: string;
  /** Inputs and the expected output of the task; run through the Python path. */
  testCases?: TestCase[];
  /** Compare the output exactly instead of ignoring spaces at the end of lines. */
  testCasesStrict?: boolean;
}

/** One check of a task: the lines the program reads and the output it must print. */
export interface TestCase {
  id: string;
  name: string;
  /** One entry per line the program reads (`input()`, `Scanner.nextLine()`). */
  input: string[];
  expectedOutput: string;
}

/** What an own operator means for the converter and the variable tracking. */
export type OperatorRole =
  | 'declaration'
  | 'init'
  | 'declinit'
  | 'assignment'
  | 'input'
  | 'output'
  | 'outputln'
  | 'return'
  | 'call';

export interface CustomOperatorEntry {
  id: string;
  title: string;
  /** With a role: a template such as "Declare {name} as {type}". Without: plain text to copy. */
  syntax: string;
  description?: string;
  role?: OperatorRole;
  /** Set when the entry comes from a ready-made list (see data/operatorLists.ts). */
  listId?: string;
}

/** Structogram checks: hints on the elements and "Prüfen" / only "Prüfen" / neither. */
export type StructogramCheckMode = 'on' | 'check' | 'off';

/** Language of the code export, the editor and the run: Python (default) or Java (desktop app). */
export type CodeLanguage = 'python' | 'java' | 'javascript' | 'csharp';

export interface AppSettings {
  language: 'de' | 'en';
  /** Which programming language the export, editor and run use. Missing = Python. */
  codeLanguage?: CodeLanguage;
  theme: 'light' | 'dark' | 'system';
  uiScale?: number;
  /** Set on the very first start until the welcome dialog has been closed. */
  onboardingPending?: boolean;
  /** Small entrance animations; on unless switched off. */
  animations?: boolean;
  /** The joke structograms and quotes on the start screen; on unless switched off. */
  showMotifs?: boolean;
  /** Only set by development builds of v3.3; moved to `operatorsByLanguage` on load. */
  starterSetOffered?: boolean;
  /** Desktop app: release whose welcome screen was already shown. */
  lastSeenVersion?: string;
  /** Desktop app: update the user chose to skip at start-up. */
  skippedUpdateVersion?: string;
  checkUpdatesOnStart?: boolean;
  /** Desktop app: how the main window opens. */
  startWindowMode?: 'fullscreen' | 'maximized' | 'window';
  defaultTrueLabel: string;
  defaultFalseLabel: string;
  defaultSwitchCases: number;
  defaultStyle: DiagramStyle;
  showInsertionHints: boolean;
  enableSuggestions: boolean;
  /** Optional cloud: upload linked projects automatically after changes. */
  cloudAutoSave?: boolean;
  acceptSuggestionsWithEnter: boolean;
  /** Superseded by structogramCheckMode, still read from older settings. */
  enableVariableCheck: boolean;
  structogramCheckMode?: StructogramCheckMode;
  /** Ids of the commands pinned to the toolbar. */
  favoriteCommands?: string[];
  examMode: boolean;
  recentFiles: string[];
  /** Own operators of German (the built-in list stays as it is). */
  customOperators?: CustomOperatorEntry[];
  /** Own operators of the other languages: every language has its own lists. */
  operatorsByLanguage?: { en?: CustomOperatorEntry[] };
}

export interface InsertionTarget {
  diagramId: string;
  parentId: string | null; // null = root nodes array
  branchKey?: 'then' | 'else' | 'body' | 'default' | string; // string = caseId
  index: number;
}
