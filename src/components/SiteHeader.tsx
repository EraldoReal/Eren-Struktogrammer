import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AppLogo } from './AppLogo';
import { useEditorStore } from '../store/editorStore';

export type SiteHeaderActive = 'home' | 'features' | 'download' | 'faq' | 'blog';

export interface SiteHeaderProps {
  active?: SiteHeaderActive;
  onNavigate?: (path: string) => void;
  onLaunchEditor: () => void;
  onSwitchLanguage?: (lang: 'de' | 'en') => void;
}

const WRAP = 'mx-auto w-full max-w-[88rem] px-4 sm:px-6 lg:px-8';
const NAV_BTN_PRIMARY =
  'whitespace-nowrap inline-flex items-center justify-center gap-2 rounded-full bg-blue-600 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 cursor-pointer';

export const SiteHeader: React.FC<SiteHeaderProps> = ({
  active,
  onNavigate,
  onLaunchEditor,
  onSwitchLanguage,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const language = useEditorStore((s) => s.appSettings.language);
  const updateAppSettings = useEditorStore((s) => s.updateAppSettings);
  const isDe = language === 'de';
  const t = (de: string, en: string) => (isDe ? de : en);

  const homePath = isDe ? '/' : '/en';
  const blogPath = isDe ? '/blog' : '/en/blog';

  const go = (path: string) => (e: React.MouseEvent) => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(path);
    }
  };

  const handleLanguageChange = (nextLang: 'de' | 'en') => {
    if (onSwitchLanguage) {
      onSwitchLanguage(nextLang);
      return;
    }
    updateAppSettings({ language: nextLang });
    if (typeof window !== 'undefined') {
      if (nextLang === 'de' && window.location.pathname === '/en') {
        window.history.pushState({}, '', '/');
      } else if (nextLang === 'en' && window.location.pathname === '/') {
        window.history.pushState({}, '', '/en');
      }
    }
  };

  const navLinkClass = (isActive: boolean) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
      isActive
        ? 'bg-neutral-100 text-neutral-900'
        : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
    }`;

  const handleFeaturesClick = (e: React.MouseEvent) => {
    setMobileMenuOpen(false);
    if (active === 'home' || active === 'features') {
      return;
    }
    if (onNavigate) {
      e.preventDefault();
      onNavigate(homePath);
      window.setTimeout(() => {
        document.getElementById('funktionen')?.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    }
  };

  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-neutral-200 bg-white/95 backdrop-blur-sm">
      <div className={`${WRAP} flex h-14 items-center justify-between gap-4`}>
        <a href={homePath} onClick={go(homePath)} className="flex shrink-0 items-center gap-2.5">
          <AppLogo className="h-6 w-6" />
          <span className="text-sm font-semibold tracking-tight text-neutral-900">Eren Struktogrammer</span>
        </a>

        <nav aria-label={t('Hauptnavigation', 'Main navigation')} className="flex items-center gap-1 sm:gap-1.5">
          <a
            href={active === 'home' || active === 'features' ? '#funktionen' : `${homePath}#funktionen`}
            onClick={handleFeaturesClick}
            className={`hidden md:inline-flex ${navLinkClass(active === 'features')}`}
          >
            {t('Funktionen', 'Features')}
          </a>
          <a
            href="/download"
            onClick={go('/download')}
            className={`hidden md:inline-flex ${navLinkClass(active === 'download')}`}
          >
            Download
          </a>
          <a
            href="/faq"
            onClick={go('/faq')}
            className={`hidden md:inline-flex ${navLinkClass(active === 'faq')}`}
          >
            FAQ
          </a>
          <a
            href={blogPath}
            onClick={go(blogPath)}
            className={`hidden md:inline-flex ${navLinkClass(active === 'blog')}`}
          >
            Blog
          </a>

          <div className="mx-1 inline-flex items-center rounded-lg border border-neutral-200 bg-neutral-100/80 p-0.5 text-xs font-medium sm:mx-2">
            <button
              type="button"
              onClick={() => handleLanguageChange('de')}
              aria-pressed={isDe}
              className={`cursor-pointer rounded-md px-2 py-1 transition-colors ${
                isDe ? 'bg-white font-semibold text-neutral-900 shadow-xs' : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              DE
            </button>
            <button
              type="button"
              onClick={() => handleLanguageChange('en')}
              aria-pressed={!isDe}
              className={`cursor-pointer rounded-md px-2 py-1 transition-colors ${
                !isDe ? 'bg-white font-semibold text-neutral-900 shadow-xs' : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={onLaunchEditor}
            className={`${NAV_BTN_PRIMARY} hidden sm:inline-flex`}
          >
            {t('Editor öffnen', 'Open editor')}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={t('Menü öffnen', 'Toggle menu')}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 transition-colors hover:bg-neutral-100 md:hidden"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </nav>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-neutral-200 bg-white md:hidden">
          <div className={`${WRAP} flex flex-col gap-1 py-3`}>
            <a
              href={active === 'home' || active === 'features' ? '#funktionen' : `${homePath}#funktionen`}
              onClick={handleFeaturesClick}
              className={navLinkClass(active === 'features')}
            >
              {t('Funktionen', 'Features')}
            </a>
            <a
              href="/download"
              onClick={(e) => {
                setMobileMenuOpen(false);
                go('/download')(e);
              }}
              className={navLinkClass(active === 'download')}
            >
              Download
            </a>
            <a
              href="/faq"
              onClick={(e) => {
                setMobileMenuOpen(false);
                go('/faq')(e);
              }}
              className={navLinkClass(active === 'faq')}
            >
              FAQ
            </a>
            <a
              href={blogPath}
              onClick={(e) => {
                setMobileMenuOpen(false);
                go(blogPath)(e);
              }}
              className={navLinkClass(active === 'blog')}
            >
              Blog
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onLaunchEditor();
              }}
              className={`${NAV_BTN_PRIMARY} mt-2 w-full py-2.5 sm:hidden`}
            >
              {t('Editor öffnen', 'Open editor')}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
