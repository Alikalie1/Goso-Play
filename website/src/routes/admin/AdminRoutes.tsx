import { usePageMeta } from '../../lib/meta';

export function AdminRoute() {
  usePageMeta('Admin | Goso Play', 'Restricted Goso Play administration.', true);
  return <main id="main-content" className="wrap page"><h1>Admin sign-in</h1><p>The protected dashboard is being set up.</p></main>;
}
