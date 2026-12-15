/** Small logos of the programming languages (drawn here, no external files). */
import React from 'react';
import type { CodeLanguage } from '../model/types.ts';

export const LanguageLogo: React.FC<{ language: CodeLanguage | 'csharp'; size?: number }> = ({ language, size = 28 }) => {
  const common = { width: size, height: size, viewBox: '0 0 32 32', 'aria-hidden': true, focusable: false } as const;
  if (language === 'python') {
    const snake = 'M15.9 2C9 2 9.4 5 9.4 5v3.1H16v1H7s-4.5-.5-4.5 6.6 3.9 6.8 3.9 6.8h2.3v-3.3s-.2-3.9 3.8-3.9h6.5s3.7.1 3.7-3.6V6.1S23.2 2 15.9 2z';
    return (
      <svg {...common}>
        <path d={snake} fill="#3776AB" />
        <circle cx="12.4" cy="5.3" r="1.2" fill="#fff" />
        <g transform="rotate(180 16 16)">
          <path d={snake} fill="#FFD43B" />
          <circle cx="12.4" cy="5.3" r="1.2" fill="#fff" />
        </g>
      </svg>
    );
  }
  if (language === 'java') {
    return (
      <svg {...common} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12.2 3.5c-2.4 2.3 2.2 3.6 0 6M17.2 3.5c-2.4 2.3 2.2 3.6 0 6" stroke="#E76F00" strokeWidth="1.8" />
        <path d="M6.5 13.5h14v7a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5z" fill="#5382A1" stroke="#5382A1" strokeWidth="1" />
        <path d="M20.5 15h1.6a3 3 0 0 1 0 6h-1.6" stroke="#5382A1" strokeWidth="1.8" />
        <path d="M5 28.5h17" stroke="#E76F00" strokeWidth="1.8" />
      </svg>
    );
  }
  if (language === 'csharp') {
    return (
      <svg {...common}>
        <path d="M16 2.5 28 9.3v13.4L16 29.5 4 22.7V9.3z" fill="#7B4FBF" />
        <text x="14" y="21.5" textAnchor="middle" fontSize="14" fontWeight="700" fontFamily="Arial, Helvetica, sans-serif" fill="#fff">C</text>
        <path d="M20 13v6M23 13v6M18.5 15h6M18.5 17.5h6" stroke="#fff" strokeWidth="1.2" fill="none" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect width="32" height="32" rx="3" fill="#F7DF1E" />
      <text x="29" y="28" textAnchor="end" fontSize="15" fontWeight="800" fontFamily="Arial, Helvetica, sans-serif" fill="#1a1a1a">
        JS
      </text>
    </svg>
  );
};
