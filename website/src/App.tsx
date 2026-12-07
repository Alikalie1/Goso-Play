import { createBrowserRouter, RouterProvider } from 'react-router';

import { SiteShell } from './components/SiteShell';
import { AdminRoute } from './routes/admin/AdminRoutes';
import {
  DownloadPage,
  HomePage,
  LearnArticlePage,
  LearnPage,
  LegalPage,
  LibraryPage,
  NotFoundPage,
  ReleasesPage,
  SupportPage,
} from './routes/public/Pages';

const router = createBrowserRouter([
  {
    element: <SiteShell />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/download', element: <DownloadPage /> },
      { path: '/whats-new', element: <ReleasesPage /> },
      { path: '/learn', element: <LearnPage /> },
      { path: '/learn/:slug', element: <LearnArticlePage /> },
      { path: '/library', element: <LibraryPage /> },
      { path: '/support', element: <SupportPage /> },
      { path: '/privacy', element: <LegalPage type="privacy" /> },
      { path: '/terms', element: <LegalPage type="terms" /> },
      { path: '/delete-account', element: <LegalPage type="delete-account" /> },
      { path: '/admin/*', element: <AdminRoute /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export function App() {
  return <RouterProvider router={router} />;
}
