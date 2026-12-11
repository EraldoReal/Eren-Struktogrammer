/** One of the 3D pictures in public/screenshots/<name>-3d.webp (made with an image model in the style of the logo). */
import React from 'react';

export const Icon3D: React.FC<{ name: string; className?: string }> = ({ name, className = 'h-16 w-16' }) => (
  <img
    src={`/screenshots/${name}-3d.webp`}
    width={480}
    height={480}
    alt=""
    aria-hidden
    loading="lazy"
    decoding="async"
    className={`pointer-events-none shrink-0 select-none mix-blend-multiply ${className}`}
  />
);
