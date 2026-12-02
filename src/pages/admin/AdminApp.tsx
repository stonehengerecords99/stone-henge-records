import { useEffect, useState } from "react";
import { fetchSession } from "../../api/admin";
import { AdminDashboard } from "./AdminDashboard";
import { AdminLogin } from "./AdminLogin";
import "../../admin.css";

export function AdminApp() {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const session = await fetchSession();
        if (!cancelled) setAuthenticated(session.authenticated);
      } catch {
        if (!cancelled) setAuthenticated(false);
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (checking) {
    return (
      <main className="page admin-page">
        <p className="page-kicker">Owner</p>
        <p className="admin-lead">Checking session…</p>
      </main>
    );
  }

  if (authenticated) {
    return <AdminDashboard onLogout={() => setAuthenticated(false)} />;
  }

  return <AdminLogin onSuccess={() => setAuthenticated(true)} />;
}