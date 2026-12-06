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
    expect(english).toContain('self-hosted'.slice(0, 0) + 'Self-hosted');
  });

  it('claims nothing that is not true of the app', () => {
    const text = JSON.stringify(ABOUT_DEVELOPER);
    expect(text).not.toMatch(/Millionen|million|award|Preis/i);
  });
});
