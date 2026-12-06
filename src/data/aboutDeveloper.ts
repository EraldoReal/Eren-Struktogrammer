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
      'Eren, Entwickler, jung und technisch sehr versiert. Er versucht, Alternativen zu alter Software zu bauen, selbst gehostet auf seinem eigenen Server.',
    ],
  },
  en: {
    heading: 'About the developer',
    paragraphs: [
      'Eren, developer, young and technically very capable. He tries to build alternatives to old software, self-hosted on his own server.',
    ],
  },
};
