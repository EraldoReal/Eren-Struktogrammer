/**
 * The "About the developer" section of the landing page. It only appears once this is filled in
 * (the texts are the developer's own, so nothing is made up here).
 */
export interface AboutDeveloperText {
  heading: string;
  /** one paragraph each */
  paragraphs: string[];
  /** optional short facts, shown as a list */
  facts?: string[];
}

export interface AboutDeveloper {
  de: AboutDeveloperText;
  en: AboutDeveloperText;
}

export const ABOUT_DEVELOPER: AboutDeveloper | null = {
  de: {
    heading: 'Über den Entwickler',
    paragraphs: [
      'Ich bin ein junger Entwickler aus Deutschland. Ich versuche, Alternativen zu alter Software zu bauen, und hoste sie selbst auf meinem eigenen Server.',
      'Ich arbeite natürlich viel mit KI, und dieses Projekt wäre ohne die Unterstützung von KI nicht möglich gewesen. Es ist mit Antigravity und Claude Code entstanden.',
      'Ich programmiere seit sechs Jahren: Angefangen habe ich mit Unity und C#, später kamen HTML und JavaScript dazu, dann Python. Dieses Projekt ist in TypeScript mit React geschrieben.',
    ],
    facts: [
      'Oberfläche: React und TypeScript, gebaut mit Vite, gestaltet mit Tailwind CSS',
      'Desktop-Apps für Windows, macOS und Linux: Tauri (Rust)',
      'Python direkt in der App: Pyodide, komplett offline',
      'Zustandsverwaltung: Zustand; getestet mit Vitest',
    ],
  },
  en: {
    heading: 'About the developer',
    paragraphs: [
      'I am a young developer from Germany. I try to build alternatives to old software, and I host it myself on my own server.',
      'Of course I work a lot with AI, and this project would not have been possible without its support. It was made with Antigravity and Claude Code.',
      'I have been programming for six years: I started with Unity and C#, later came HTML and JavaScript, then Python. This project is written in TypeScript with React.',
    ],
    facts: [
      'Interface: React and TypeScript, built with Vite, styled with Tailwind CSS',
      'Desktop apps for Windows, macOS and Linux: Tauri (Rust)',
      'Python inside the app: Pyodide, completely offline',
      'State management: Zustand; tested with Vitest',
    ],
  },
};
