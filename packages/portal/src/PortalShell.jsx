import { useLoadingAnimation } from './hooks/useLoadingAnimation';
import { BrandSplash } from './components/Brand';
import { Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { OrderProvider } from './context/OrderContext';
import { portal, roleLabel } from './portal';
export function PortalProviders({ children }) {
  return <AuthProvider><OrderProvider><SessionEntrance>{children}</SessionEntrance></OrderProvider></AuthProvider>;
}
function SessionEntrance({ children }) {
  const { loading } = useAuth();
  const animation = useLoadingAnimation(loading);
  return animation.pending ? <BrandSplash onComplete={animation.complete} /> : children;
}
export function ProtectedRoute({ children }) {
  const { user, loading, authError, logoutPending, refreshSession } = useAuth();
  if (loading) return <BrandSplash />;
  if (authError && (!user || logoutPending)) return <div role="alert" className="mx-auto max-w-sm px-5 py-10">
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
      <p>{logoutPending ? authError : 'Couldn’t connect to SpoonAte.'}</p>
      <button type="button" onClick={refreshSession} className="mt-3 min-h-11 rounded-lg border border-amber-300 px-4 font-semibold">Retry</button>
    </div>
  </div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== portal) return <p role="alert" className="p-8">Sign in with your {roleLabel(portal).toLowerCase()} account.</p>;
  return children;
}
