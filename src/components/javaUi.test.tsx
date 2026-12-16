import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { JavaOutcome } from '../engine/javaRun/session.ts';
import { useEditorStore } from '../store/editorStore';
import { CodeLanguageControl } from './CodeLanguageControl';
import { JavaSetupPanel, describeJavaOutcome } from './JavaConsole';
import { TaskBanner } from './TaskBanner';

describe('java console texts', () => {
  const cases: [JavaOutcome, RegExp, RegExp][] = [
    [{ kind: 'success', durationMs: 1234 }, /Programm beendet \(1,23 s\)/, /Program finished \(1\.23 s\)/],
    [{ kind: 'exit', code: 1, durationMs: 5, line: 3 }, /Code 1/, /code 1/],
    [{ kind: 'compile-error', text: "Main.java:3: error: ';' expected", line: 3 }, /nicht übersetzen[\s\S]*Main\.java:3/, /does not compile[\s\S]*Main\.java:3/],
    [{ kind: 'stopped' }, /gestoppt/, /stopped/],
    [{ kind: 'timeout' }, /2 Minuten/, /2 minutes/],
    [{ kind: 'output-limit' }, /zu viele Ausgaben/, /too much output/],
    [{ kind: 'failed', message: 'boom' }, /nicht gestartet[\s\S]*boom/, /could not be started[\s\S]*boom/],
  ];
  it.each(cases)('says what happened (%j)', (outcome, de, en) => {
    expect(describeJavaOutcome(outcome, true)?.text).toMatch(de);
    expect(describeJavaOutcome(outcome, false)?.text).toMatch(en);
  });
  it('a missing JDK has its own panel instead of a line', () => {
    expect(describeJavaOutcome({ kind: 'no-jdk', tooOld: null }, true)).toBeNull();
  });
});

describe('missing JDK panel', () => {
  const html = (isDe: boolean, tooOld: number | null) =>
    renderToString(<JavaSetupPanel isDe={isDe} isDark={false} tooOld={tooOld} onInstalled={() => undefined} />);

  it('explains and offers the download in both languages', () => {
    const de = html(true, null);
    expect(de).toContain('Java gebraucht');
    expect(de).toContain('Java herunterladen');
    expect(de).toContain('adoptium.net');
    const en = html(false, null);
    expect(en).toContain('Java is needed');
    expect(en).toContain('Download Java');
  });

  it('names the old version', () => {
    expect(html(true, 8)).toContain('zu alt (Version 8)');
    expect(html(false, 8)).toContain('too old (version 8)');
  });
});

describe('language choice', () => {
  it('in the browser Java is not selectable and says why', () => {
    const html = renderToString(<CodeLanguageControl name="t" value="java" onChange={() => undefined} isDe />);
    expect(html).toMatch(/data-code-language="java"[^>]*disabled|disabled[^>]*data-code-language="java"/);
    expect(html).toContain('Java und C# gibt es in der Desktop-App');
    // Python is the one that is selected, even though the saved setting says Java
    expect(html).toMatch(/aria-checked="true"[^>]*data-code-language="python"/);
  });
  it('English text', () => {
    expect(renderToString(<CodeLanguageControl name="t" value="python" onChange={() => undefined} isDe={false} />)).toContain('Java and C# are part of the desktop app');
  });
});

describe('task banner', () => {
  it('shows nothing without a task and the text, author and test cases with one', () => {
    useEditorStore.getState().newProject(`task${Math.random()}`);
    expect(renderToString(<TaskBanner isDe />)).toBe('');
    useEditorStore.getState().setTask({ text: 'Berechne die Fläche.', author: 'Frau Ä' });
    useEditorStore.getState().setTestCases([{ id: 'a', name: 'x', input: [], expectedOutput: '1' }]);
    const de = renderToString(<TaskBanner isDe onOpenTests={() => undefined} />);
    expect(de).toContain('Aufgabe von Frau Ä');
    expect(de).toContain('Berechne die Fläche.');
    expect(de).toContain('1 Testfall ansehen');
    const en = renderToString(<TaskBanner isDe={false} />);
    expect(en).toContain('Task from Frau Ä');
    expect(en).not.toContain('test cases');
  });
});

describe('language choice with JavaScript', () => {
  it('JavaScript is selectable in the browser and has a logo; Java is not', () => {
    const html = renderToString(<CodeLanguageControl name="t" value="javascript" onChange={() => undefined} isDe />);
    expect(html).toMatch(/aria-checked="true"[^>]*data-code-language="javascript"/);
    expect(html).not.toMatch(/disabled[^>]*data-code-language="javascript"/);
    expect(html).toMatch(/disabled[^>]*data-code-language="java"/);
    expect(html).toMatch(/disabled[^>]*data-code-language="csharp"/);
    expect((html.match(/<svg/g) ?? []).length).toBe(4);
    expect(html).toContain('ohne Installation');
  });
});

describe('C# in the UI', () => {
  it('has a disabled card with logo in the browser', () => {
    const html = renderToString(<CodeLanguageControl name="t" value="python" onChange={() => undefined} isDe />);
    expect(html).toMatch(/disabled[^>]*data-code-language="csharp"/);
    expect(html).toContain('>C#<');
  });
  it('the setup panel speaks about the .NET SDK, with Microsoft as third party', () => {
    const panel = (isDe: boolean, tooOld: number | null) =>
      renderToString(<JavaSetupPanel runtime="csharp" isDe={isDe} isDark={false} tooOld={tooOld} onInstalled={() => undefined} />);
    expect(panel(true, null)).toContain('.NET SDK gebraucht');
    expect(panel(true, null)).toContain('dotnet.microsoft.com');
    expect(panel(false, null)).toContain('The .NET SDK is needed');
    expect(panel(false, null)).toContain('Download the .NET SDK');
    expect(panel(true, 5)).toContain('.NET SDK ist zu alt (Version 5)');
    expect(panel(true, null)).not.toContain('Java');
  });
  it('outcome texts name .NET, not Java', () => {
    expect(describeJavaOutcome({ kind: 'failed', message: 'x' }, true, 'csharp')?.text).toContain('.NET konnte nicht gestartet');
    expect(describeJavaOutcome({ kind: 'failed', message: 'x' }, false, 'csharp')?.text).toContain('.NET could not be started');
  });
});
