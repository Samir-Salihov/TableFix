const icon = (path: string, alt: string) => ({
  alt,
  src: `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50" viewBox="0 0 50 50"><circle cx="25" cy="25" r="24" fill="none" stroke="currentColor" stroke-width="1.5"/>${path}</svg>`,
  )}`,
});

export const SOCIAL_ICONS = [
  icon(
    '<path fill="currentColor" d="M25 14c-6.1 0-11 4.9-11 11 0 4.9 3.2 9 7.6 10.4.6.1.8-.3.8-.6v-2.1c-3.1.7-3.8-1.5-3.8-1.5-.5-1.3-1.3-1.6-1.3-1.6-1.1-.8.1-.8.1-.8 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.4-5.5-6.1 0-1.3.5-2.4 1.2-3.3-.1-.3-.5-1.6.1-3.3 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.7.2 3 .1 3.3.8.9 1.2 2 1.2 3.3 0 4.7-2.8 5.8-5.5 6.1.4.4.8 1.1.8 2.3v3.4c0 .3.2.7.8.6A11 11 0 0 0 36 25c0-6.1-4.9-11-11-11z"/>',
    "GitHub",
  ),
  icon(
    '<rect x="14" y="17" width="22" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path fill="currentColor" d="M14 19l11 8 11-8"/>',
    "Mail",
  ),
  icon(
    '<circle cx="25" cy="28" r="4" fill="none" stroke="currentColor" stroke-width="1.5"/><path fill="none" stroke="currentColor" stroke-width="1.5" d="M20 22v-2a5 5 0 0 1 10 0v2"/>',
    "Secure",
  ),
] as const;
