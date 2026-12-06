import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ABOUT_DEVELOPER } from '../data/aboutDeveloper';
import { AboutDeveloperSection } from './AboutDeveloperSection';

describe('about the developer', () => {
  it('has texts in both languages and shows them', () => {
    expect(ABOUT_DEVELOPER).not.toBeNull();
    expect(renderToString(<AboutDeveloperSection isDe />)).toContain('Über den Entwickler');
    const english = renderToString(<AboutDeveloperSection isDe={false} />);
    expect(english).toContain('About the developer');
    expect(english).toContain('self-hosted on his own server');
    expect(renderToString(<AboutDeveloperSection isDe />)).toContain('selbst gehostet auf seinem eigenen Server');
  });

  it('is only what the developer said: short, with no facts of its own', () => {
    for (const about of [ABOUT_DEVELOPER!.de, ABOUT_DEVELOPER!.en]) {
      expect(about.paragraphs).toHaveLength(1);
      expect(about.facts).toBeUndefined();
    }
  });
});
