import React from 'react';
import { ABOUT_DEVELOPER } from '../data/aboutDeveloper';

/** "About the developer": renders nothing until the developer's own texts are in `data/aboutDeveloper.ts`. */
export const AboutDeveloperSection: React.FC<{ isDe: boolean }> = ({ isDe }) => {
  if (!ABOUT_DEVELOPER) return null;
  const about = isDe ? ABOUT_DEVELOPER.de : ABOUT_DEVELOPER.en;
  return (
    <section id="entwickler" aria-labelledby="about-heading" className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs">
      <h2 id="about-heading" className="text-xl font-semibold tracking-tight text-neutral-900 sm:text-2xl">
        {about.heading}
      </h2>
      <div className="space-y-2 max-w-3xl">
        {about.paragraphs.map((paragraph) => (
          <p key={paragraph} className="text-sm text-neutral-600 leading-relaxed">
            {paragraph}
          </p>
        ))}
      </div>
      {about.facts && about.facts.length > 0 && (
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-slate-900">{isDe ? 'Technik' : 'Tech stack'}</h3>
          <ul className="list-disc pl-5 text-sm text-slate-600 space-y-0.5">
            {about.facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};
