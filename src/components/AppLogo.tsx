import React from 'react';

/** The app icon (same artwork as the desktop app, see public/logo.svg). */
export const AppLogo: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <img src="/logo.svg" width="32" height="32" alt="" aria-hidden="true" className={`shrink-0 ${className}`} />
);
