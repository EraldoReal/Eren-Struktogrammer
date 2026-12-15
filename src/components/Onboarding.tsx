/** Welcome dialog of the very first start: the few settings worth choosing before drawing. */
import React from 'react';
import type { StructogramCheckMode } from '../model/types.ts';
import { checkModePatch, structogramCheckMode } from '../store/checkMode.ts';
import { useEditorStore } from '../store/editorStore.ts';
import { getPlatformAdapter } from '../platform/adapter.ts';
import { startWindowMode } from '../platform/windowMode.ts';
import { OperatorListPicker } from './OperatorListPicker.tsx';
import { UI_SCALES } from '../utils/onboarding.ts';
import { AppLogo } from './AppLogo.tsx';
import { CheckModeControl } from './HintViews.tsx';
import { CodeLanguageControl } from './CodeLanguageControl.tsx';
import { IS_EXAM_EDITION } from '../config/edition.ts';

const LABEL = 'mb-1.5 text-[0.8125rem] font-semibold';
const HELP = 'mt-1.5 text-xs text-slate-500 dark:text-slate-400';

function Segmented<T extends string | number>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-md border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5 text-xs">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={`flex-1 whitespace-nowrap rounded px-2 py-1 cursor-pointer ${
            value === option.value
              ? 'bg-white dark:bg-slate-950 font-semibold shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export const Onboarding: React.FC<{ onRequestLanguage?: () => void }> = ({ onRequestLanguage }) => {
  const settings = useEditorStore((s) => s.appSettings);
  const update = useEditorStore((s) => s.updateAppSettings);
  const isDe = settings.language === 'de';
  const text = (de: string, en: string) => (isDe ? de : en);
  const checkMode = structogramCheckMode(settings);
  // in exam mode the checks are locked anyway
  const offerChecks = !settings.examMode;
  const isDesktop = getPlatformAdapter().isDesktop;
  const done = () => update({ onboardingPending: false });
  const checkHelp: Record<StructogramCheckMode, string> = isDe
    ? {
        on: 'Mögliche Fehler werden direkt am Kasten markiert, zum Beispiel eine Variable, die es noch nicht gibt.',
        check: 'Beim Zeichnen bleibt alles ruhig. Hinweise siehst du erst, wenn du auf „Prüfen“ klickst.',
        off: 'Keine Hinweise und kein „Prüfen“.',
      }
    : {
        on: 'Possible mistakes are marked right on the element, for example a variable that does not exist yet.',
        check: 'Drawing stays quiet. You only see hints when you click “Check”.',
        off: 'No hints and no “Check” button.',
      };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      data-testid="onboarding"
      onKeyDown={(e) => {
        e.stopPropagation(); // the editor's shortcuts rest while this is open
        if (e.key === 'Escape') done();
      }}
      className="no-print fixed inset-0 z-[95] flex overflow-auto bg-slate-900/50 p-4 backdrop-blur-sm"
    >
      <div className="anim-pop m-auto w-full max-w-[28rem] md:max-w-[48rem] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 text-slate-900 dark:text-slate-100 shadow-2xl">
        <div className="mb-5 flex items-center gap-3">
          <AppLogo className="h-11 w-11 shrink-0" />
          <div>
            <h2 id="onboarding-title" className="text-lg font-semibold">{text('Willkommen beim Struktogrammer', 'Welcome to the Struktogrammer')}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{text('Kurz einrichten, dann geht’s los.', 'A quick setup, then you can start.')}</p>
          </div>
        </div>

        <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
          <div className="space-y-4">
          <section>
            <h3 className={LABEL}>{text('Design', 'Appearance')}</h3>
            <div role="radiogroup" aria-label={text('Design', 'Appearance')} className="grid grid-cols-2 gap-3">
              {([
                ['light', text('Hell', 'Light'), 'bg-slate-100 border-slate-300', 'bg-white border-slate-300'],
                ['dark', text('Dunkel', 'Dark'), 'bg-slate-950 border-slate-700', 'bg-slate-800 border-slate-600'],
              ] as const).map(([value, label, back, box]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={settings.theme === value}
                  data-theme-choice={value}
                  onClick={() => update({ theme: value })}
                  className={`rounded-xl border-2 p-2 text-[0.8125rem] font-semibold cursor-pointer ${
                    settings.theme === value ? 'border-blue-600' : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <span className={`mb-1.5 flex h-14 flex-col justify-center gap-1 rounded-lg border px-4 ${back}`}>
                    <span className={`h-3 rounded-sm border ${box}`} />
                    <span className={`h-3 rounded-sm border ${box}`} />
                  </span>
                  {label}
                </button>
              ))}
            </div>
          </section>

          <section>
            <h3 className={LABEL}>{text('Größe der Oberfläche', 'Interface size')}</h3>
            <Segmented
              label={text('Größe der Oberfläche', 'Interface size')}
              value={settings.uiScale ?? 1}
              options={UI_SCALES.map((value) => ({ value, label: `${Math.round(value * 100)} %` }))}
              onChange={(uiScale) => update({ uiScale })}
            />
            <p className={HELP}>{text('Später jederzeit im Menü „Ansicht“ änderbar.', 'Change it any time in the “View” menu.')}</p>
          </section>

          <section>
            <h3 className={LABEL}>{text('Sprache', 'Language')}</h3>
            <Segmented
              label={text('Sprache', 'Language')}
              value={settings.language}
              options={[{ value: 'de', label: 'Deutsch' }, { value: 'en', label: 'English' }]}
              onChange={(language) => update({ language })}
            />
            {onRequestLanguage && (
              <button type="button" onClick={onRequestLanguage} data-action="request-language" className="mt-1.5 text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">
                {text('Deine Sprache fehlt? Sprache anfragen', 'Your language is missing? Request it')}
              </button>
            )}
          </section>
          </div>
          <div className="space-y-4">
          {offerChecks && (
            <section>
              <h3 className={LABEL}>{text('Hinweise beim Zeichnen', 'Hints while drawing')}</h3>
              <CheckModeControl
                name="check-mode-onboarding"
                label={text('Hinweise beim Zeichnen', 'Hints while drawing')}
                value={checkMode}
                labels={isDe ? { on: 'An', check: 'Nur beim Prüfen', off: 'Aus' } : { on: 'On', check: 'On request', off: 'Off' }}
                onChange={(mode) => update(checkModePatch(mode))}
              />
              <p className={`${HELP} min-h-8`}>{checkHelp[checkMode]}</p>
            </section>
          )}

          {!IS_EXAM_EDITION && (
            <section>
              <h3 className={LABEL}>{text('Programmiersprache', 'Programming language')}</h3>
              <CodeLanguageControl name="onboarding" value={settings.codeLanguage} onChange={(codeLanguage) => update({ codeLanguage })} isDe={isDe} />
            </section>
          )}

          <section>
            <h3 className={LABEL}>{text('Startbild und Effekte', 'Start screen and effects')}</h3>
            <div className="space-y-1.5">
              {([
                ['showMotifs', text('Sprüche im Startbild anzeigen', 'Show quotes on the start screen')],
                ['animations', text('Animationen', 'Animations')],
              ] as const).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-[0.8125rem] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    data-setting={key}
                    checked={settings[key] !== false}
                    onChange={(e) => update({ [key]: e.target.checked })}
                    className="h-3.5 w-3.5 accent-blue-600"
                  />
                  {label}
                </label>
              ))}
            </div>
          </section>

          {!isDe && (
            <section>
              <h3 className={LABEL}>Pseudocode lists</h3>
              <OperatorListPicker compact />
              <p className={HELP}>The program understands the commands of the lists you pick, so Python conversion, suggestions and checks work right away. Change them any time in the Operators panel.</p>
            </section>
          )}

          {isDesktop && (
            <section>
              <h3 className={LABEL}>{text('Fenster beim Start', 'Window at start-up')}</h3>
              <Segmented
                label={text('Fenster beim Start', 'Window at start-up')}
                value={startWindowMode(settings.startWindowMode)}
                options={[
                  { value: 'maximized', label: text('Maximiert', 'Maximised') },
                  { value: 'fullscreen', label: text('Vollbild', 'Full screen') },
                  { value: 'window', label: text('Fenster', 'Window') },
                ]}
                onChange={(mode) => update({ startWindowMode: mode })}
              />
            </section>
          )}
          </div>
        </div>

        <button
          type="button"
          autoFocus
          onClick={done}
          className="mt-6 w-full rounded-lg bg-blue-600 py-2.5 text-[0.8125rem] font-semibold text-white hover:bg-blue-700 cursor-pointer"
        >
          {text('Los geht’s', 'Get started')}
        </button>
        <p className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400">
          {text('Alles lässt sich später ändern.', 'Everything can be changed later.')}
        </p>
      </div>
    </div>
  );
};
