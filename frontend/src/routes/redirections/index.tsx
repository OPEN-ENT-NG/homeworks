import { matchPath } from 'react-router-dom';

/**
 * Handles backward compatibility for legacy AngularJS URLs (hash routing).
 * Redirects #/old-path formats to the new React routes.
 */
export const manageRedirections = (): string | null => {
  const hash = window.location.hash;
  if (!hash || !hash.startsWith('#/')) return null;

  const hashPath = hash.substring(1);

  const redirections: Array<{
    pattern: string;
    to: (params: Record<string, string>) => string;
  }> = [
    { pattern: '/view-homeworks/:id', to: (p) => `/id/${p.id}` },
    { pattern: '/edit-homeworks/:id', to: (p) => `/id/${p.id}` },
    { pattern: '/create-homeworks', to: () => '/' },
  ];

  for (const { pattern, to } of redirections) {
    const match = matchPath(pattern, hashPath);
    if (match?.params) {
      return to(match.params as Record<string, string>);
    }
  }

  return null;
};
