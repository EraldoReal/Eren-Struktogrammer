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
      'Eren ist Entwickler, jung und technisch sehr versiert. Er baut moderne Alternativen zu veralteter Software, wie hier zum Java-Programm HuS Struktogrammer, und betreibt sie selbst auf seinem eigenen Server.',
      'Der Struktogrammer ist aus dem Wunsch entstanden, dass ein Werkzeug für den Informatik-Unterricht sofort startet, ohne Java, ohne Konto und ohne dass Schülerdaten irgendwo landen. Fehlerberichte, Wünsche und Sprachanfragen kommen direkt bei ihm an und fließen in die nächste Version ein.',
    ],
    facts: [
      'Läuft im Browser und als App für Windows, macOS und Linux',
      'Keine Konten, keine Werbung: Deine Dateien bleiben auf deinem Gerät',
      'Selbst gehostet auf eigenem Server in Deutschland',
      'Der Quellcode ist auf GitHub einsehbar (nicht kommerzielle Nutzung frei)',
    ],
  },
  en: {
    heading: 'About the developer',
    paragraphs: [
      'Eren is a developer, young and technically very capable. He builds modern alternatives to outdated software, here to the Java program HuS Struktogrammer, and runs them himself on his own server.',
      'The Struktogrammer grew out of the wish for a tool for computer science classes that starts right away: no Java, no account, and no student data ending up anywhere. Bug reports, wishes and language requests reach him directly and shape the next version.',
    ],
    facts: [
      'Runs in the browser and as an app for Windows, macOS and Linux',
      'No accounts, no ads: your files stay on your device',
      'Self-hosted on his own server in Germany',
      'The source code is on GitHub (free for non-commercial use)',
    ],
  },
};
