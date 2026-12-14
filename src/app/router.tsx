import { lazy, Suspense, useEffect, useSyncExternalStore } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
  Link,
} from "react-router-dom";
import { clearSession, getSession, subscribe } from "../shared/api/session";
import { ErrorBoundary } from "../shared/ui/ErrorBoundary";
import { Button, Loading } from "../shared/ui/Controls";
const Login = lazy(() => import("../features/auth/LoginPage"));
const Billing = lazy(() => import("../features/billing/BillingPage"));
function Shell() {
  const session = useSyncExternalStore(subscribe, getSession);
  const location = useLocation();
  useEffect(() => {
    document.getElementById("main")?.focus();
  }, [location.pathname]);
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:bg-white focus:p-3"
      >
        Skip to main content
      </a>
      <header className="border-b border-slate-300 bg-white p-4">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <span className="font-bold text-xl">Healthcare Billing</span>
          {session && <Button onClick={clearSession}>Sign out</Button>}
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-6xl p-4 sm:p-8">
        <ErrorBoundary key={location.pathname}>
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
    </>
  );
}
function Guard() {
  const session = useSyncExternalStore(subscribe, getSession);
  return session ? <Outlet /> : <Navigate to="/login" replace />;
}
export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Navigate to="/billing" replace />} />
          <Route path="login" element={<Login />} />
          <Route element={<Guard />}>
            <Route path="billing" element={<Billing />} />
          </Route>
          <Route
            path="*"
            element={
              <>
                <h1>Page not found</h1>
                <Link to="/">Return home</Link>
              </>
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
