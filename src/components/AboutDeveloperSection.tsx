import React from 'react';
import { ABOUT_DEVELOPER } from '../data/aboutDeveloper';

/** "About the developer": renders nothing until the developer's own texts are in `data/aboutDeveloper.ts`. */
export const AboutDeveloperSection: React.FC<{ isDe: boolean }> = ({ isDe }) => {
  if (!ABOUT_DEVELOPER) return null;
  const about = isDe ? ABOUT_DEVELOPER.de : ABOUT_DEVELOPER.en;
  return (
    <section id="entwickler" aria-labelledby="about-heading" className="bg-white border border-slate-300 rounded-lg p-5 sm:p-6 shadow-xs space-y-3">
      <h2 id="about-heading" className="text-base sm:text-lg font-bold text-slate-900">
        {about.heading}
      </h2>
      <div className="space-y-2 max-w-3xl">
        {about.paragraphs.map((paragraph) => (
          <p key={paragraph} className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {paragraph}
          </p>
        ))}
      </div>
      {about.facts && about.facts.length > 0 && (
        <div className="space-y-1">
          <h3 className="text-xs sm:text-sm font-semibold text-slate-900">{isDe ? 'Technik' : 'Tech stack'}</h3>
          <ul className="list-disc pl-5 text-xs sm:text-sm text-slate-600 space-y-0.5">
            {about.facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};
