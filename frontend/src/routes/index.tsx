import { QueryClient } from '@tanstack/react-query';
import { RouteObject, createBrowserRouter } from 'react-router-dom';

import { NotFound } from './errors/not-found';
import { PageError } from './errors/page-error';
import { manageRedirections } from './redirections';

const routes = (_queryClient: QueryClient): RouteObject[] => [
  {
    path: '/',
    async lazy() {
      const { loader, Root: Component } = await import('~/routes/root');
      return { loader, Component };
    },
    errorElement: <PageError />,
    children: [
      {
        index: true,
        async lazy() {
          const { ExplorerRoute: Component } =
            await import('~/routes/explorer');
          return { Component };
        },
      },
      {
        path: 'id/:resourceId',
        async lazy() {
          const { NotebookRoute: Component } =
            await import('~/routes/notebook');
          return { Component };
        },
      },
    ],
  },
  /* 404 Page */
  {
    path: '*',
    element: <NotFound />,
  },
];

export const basename = import.meta.env.PROD ? '/homeworks' : '/';

export const router = (queryClient: QueryClient) => {
  // Initial load / refresh: convert the legacy hash URL BEFORE creating the
  // router, so React Router starts directly on the correct route.
  const redirectPath = manageRedirections();

  if (redirectPath) {
    const newUrl =
      window.location.origin + basename.replace(/\/$/g, '') + redirectPath;
    window.history.replaceState(null, '', newUrl);
  }

  const browserRouter = createBrowserRouter(routes(queryClient), {
    basename,
  });

  // Navigation from the explorer (app already loaded): ode-explorer does a
  // window.open to a #/view-homeworks/:id URL, which only changes the hash => no
  // reload, so the block above does not re-run. Replay the redirection on
  // hashchange to route to the matching React route.
  window.addEventListener('hashchange', () => {
    const liveRedirect = manageRedirections();
    if (liveRedirect) {
      browserRouter.navigate(liveRedirect, { replace: true });
    }
  });

  return browserRouter;
};
