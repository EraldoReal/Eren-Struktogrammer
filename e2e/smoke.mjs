// Headless browser smoke test (Chrome, via playwright-core). Needs a running preview of the WEB build:
//   npm run build:web && npx vite preview --port 4173   (then)   node e2e/smoke.mjs [shotDir]
// Checks: the editor starts without errors in English and German, language choice, task tab and banner,
// settings, and that no German text is left in the English UI of the new parts.
import { chromium } from 'playwright-core';

const BASE = process.env.E2E_URL ?? 'http://localhost:4173/';
const shots = process.argv[2];
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const failures = [];
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failures.push(what);
};

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
const shot = (name) => shots && page.screenshot({ path: `${shots}/${name}.png` });

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Open editor', exact: true }).first().click();
await page.getByText('Welcome to the Struktogrammer').waitFor();

// Onboarding: language choice
const python = page.getByRole('radio', { name: /^Python/ });
check((await page.getByText('Programming language').count()) > 0, 'onboarding has the programming language section');
check(await page.getByRole('radio', { name: 'Java', exact: true }).isDisabled(), 'Java is not selectable in the browser');
check(await page.getByRole('radio', { name: 'C#', exact: true }).isDisabled(), 'C# is not selectable in the browser');
check((await python.getAttribute('aria-checked')) === 'true', 'Python is selected in the browser');
await page.getByRole('button', { name: 'Get started' }).click();
await page.waitForTimeout(500);

// Start a project, open Check → Task
await page.getByText('Empty structogram').first().click().catch(() => {});
await page.waitForTimeout(500);
await shot('editor-en');
await page.keyboard.press('Meta+K');
await page.keyboard.type('task');
await page.waitForTimeout(300);
check((await page.getByText('Task and test cases').count()) > 0, 'command palette finds "Task and test cases"');
await page.keyboard.press('Enter');
await page.getByTestId('test-cases').waitFor();
await page.getByLabel('Task text').fill('Compute the area of a circle.');
await page.getByLabel('Task from').fill('Ms Meier, 10b');
await page.getByTestId('test-add').click();
await page.getByLabel(/^Inputs/).first().fill('3');
await page.getByLabel(/^Expected output/).first().fill('9');
await shot('task-en');
check((await page.getByTestId('task-banner').count()) > 0, 'task banner shows');
const bannerText = await page.getByTestId('task-banner').innerText();
check(/Task from Ms Meier, 10b/.test(bannerText) && /circle/.test(bannerText), 'banner has author and text');
check(/View 1 test case/.test(bannerText), 'banner offers the test cases');

// The English UI must not contain German in the new panel
const panel = await page.getByTestId('test-cases').innerText();
const german = panel.match(/\b(Aufgabe|Testfall|Testfälle|erwartet|bekommen|Eingaben|Ausgabe|prüfen|Bestanden|bestanden|Genau|Stopp)\b/g);
check(!german, `no German in the English task panel${german ? ': ' + german.join(',') : ''}`);

// Without consent the browser must not run Python
await page.getByTestId('test-run').count().then((n) => check(n === 0, 'no run button before Python consent'));

// Settings
await page.getByLabel(/^Application Settings/).click();
await page.waitForTimeout(500);
const settingsText = await page.locator('body').innerText();
check(/Programming language/.test(settingsText), 'settings has the programming language');
await shot('settings-en');
// Switch to German in the settings and check the task panel and banner
await page.locator('select').first().selectOption({ label: 'Deutsch (DE)' });
await page.getByRole('button', { name: /^(Save|Speichern)$/ }).click();
await page.waitForTimeout(500);
await page.waitForTimeout(500);
const bodyDe = await page.locator('body').innerText();
check(/Aufgabe von Ms Meier, 10b/.test(bodyDe), 'banner switches to German');
await shot('editor-de');

// JavaScript runs right in the browser: choose it in the settings, open the editor, run a program with input
await page.getByLabel(/^Programmeinstellungen/).click();
await page.locator('[data-code-language="javascript"]').first().click();
await page.getByRole('button', { name: /^(Save|Speichern)$/ }).click();
await page.waitForTimeout(400);
await page.keyboard.press('Meta+K');
await page.keyboard.type('JavaScript-Editor');
await page.waitForTimeout(300);
await page.keyboard.press('Enter');
await page.getByTestId('python-editor').waitFor();
check((await page.getByTestId('python-editor').getAttribute('aria-label')) === 'JavaScript-Editor', 'the editor is the JavaScript editor');
const editorText = await page.locator('.cm-content').innerText();
check(/Hallo Welt/.test(editorText), 'the JavaScript editor starts with a hello world');
await page.locator('.cm-content').click();
await page.keyboard.press('Meta+A');
await page.keyboard.type('const n = parseInt(prompt("n: "), 10);\nconsole.log([n, n * n]);\n');
await page.getByRole('button', { name: 'Ausführen' }).click();
await page.getByLabel('Eingabe für das Programm').waitFor();
await page.getByLabel('Eingabe für das Programm').fill('7');
await page.keyboard.press('Enter');
await page.waitForFunction(() => /\[ 7, 49 \]/.test(document.querySelector('[data-testid="python-console"]')?.textContent ?? ''), null, { timeout: 15000 });
check(true, 'a JavaScript program with input runs in the browser');
await shot('javascript-run');

check(errors.length === 0, `no console or page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
await browser.close();
if (failures.length) {
  console.log(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log('\nall checks passed');
