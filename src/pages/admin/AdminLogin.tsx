import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { login } from "../../api/admin";

type Props = {
  onSuccess: () => void;
};

export function AdminLogin({ onSuccess }: Props) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(password);
      onSuccess();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Login failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="page admin-page">
      <p className="page-kicker">Stone Henge Records</p>
      <h1 className="page-title">Owner</h1>
      <p className="admin-lead">Sign in to update artists, shop, shows, and images.</p>
      <div className="admin-login-card">
        <form className="admin-form" onSubmit={onSubmit}>
          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {error ? <p className="admin-error">{error}</p> : null}
          <button type="submit" className="admin-btn" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <Link className="admin-link" to="/">
          Back to site
        </Link>
      </div>
    </main>
  );
}