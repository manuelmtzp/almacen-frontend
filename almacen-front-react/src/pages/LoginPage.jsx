import { useState } from "react";
import { signIn } from "../api.js";

function LoginPage({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      onLogin(await signIn(username.trim(), password));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card login-card">
      <h2>Iniciar sesión</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <label>
            Usuario
            <input
              autoComplete="username"
              maxLength={50}
              required
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </label>
          <label>
            Contraseña
            <input
              autoComplete="current-password"
              maxLength={255}
              required
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
        </div>
        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}
        <div className="actions">
          <button className="button primary" disabled={submitting} type="submit">
            {submitting ? "Ingresando…" : "Entrar"}
          </button>
        </div>
      </form>
    </section>
  );
}

export default LoginPage;
