import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ABOUT_DEVELOPER } from '../data/aboutDeveloper';
import { AboutDeveloperSection } from './AboutDeveloperSection';

describe('about the developer', () => {
  it('has texts in both languages and shows them in the first person', () => {
    expect(ABOUT_DEVELOPER).not.toBeNull();
    const german = renderToString(<AboutDeveloperSection isDe />);
    expect(german).toContain('Über den Entwickler');
    expect(german).toContain('Ich bin ein junger Entwickler aus Deutschland');
    const english = renderToString(<AboutDeveloperSection isDe={false} />);
    expect(english).toContain('About the developer');
    expect(english).toContain('I am a young developer from Germany');
  });

  it('names the tools it was made with and the real stack', () => {
    const text = JSON.stringify(ABOUT_DEVELOPER);
    for (const word of ['Antigravity', 'Claude Code', 'TypeScript', 'React', 'Tauri', 'Pyodide']) expect(text).toContain(word);
    expect(text).not.toMatch(/\ber ist\b|\bhe is\b/i); // it is written by the developer, not about him
  });
});
