import { useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthContext";

export function AuthScreen() {
  const { signIn, signUp } = useAuth();
  const [registerMode, setRegisterMode] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (registerMode) await signUp(email, password);
      else await signIn(email, password);
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Não foi possível entrar.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-aside">
        <a className="brand brand-light" href="/" aria-label="Ritmo início">
          <span className="brand-mark">r</span> ritmo
        </a>
        <div className="aside-copy">
          <span className="eyebrow eyebrow-light">MENOS RUÍDO, MAIS RITMO</span>
          <h1>
            Um passo de cada vez.
            <br />
            <em>Do seu jeito.</em>
          </h1>
          <p>
            Organize suas tarefas com clareza e tenha espaço para fazer o que
            realmente importa.
          </p>
        </div>
        <div className="aside-note">
          <span className="status-dot" /> Seu próximo grande dia começa pequeno.
        </div>
        <div className="aside-orbit orbit-one" />
        <div className="aside-orbit orbit-two" />
      </section>
      <section className="auth-main">
        <div className="auth-mobile-brand">
          <a className="brand" href="/">
            <span className="brand-mark">r</span> ritmo
          </a>
        </div>
        <div className="auth-card">
          <span className="eyebrow">
            {registerMode ? "COMECE POR AQUI" : "BEM-VINDO DE VOLTA"}
          </span>
          <h2>{registerMode ? "Crie sua conta" : "Entre no seu espaço"}</h2>
          <p className="muted">
            {registerMode
              ? "Só o essencial para começar."
              : "Suas tarefas estão esperando por você."}
          </p>
          <form onSubmit={submit} className="auth-form">
            <label htmlFor="email">E-mail</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="voce@email.com"
            />
            <label htmlFor="password">Senha</label>
            <input
              id="password"
              type="password"
              autoComplete={registerMode ? "new-password" : "current-password"}
              minLength={registerMode ? 8 : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder={
                registerMode ? "Pelo menos 8 caracteres" : "Sua senha"
              }
            />
            {error && (
              <div role="alert" className="alert">
                {error}
              </div>
            )}
            <button
              className="button button-primary auth-submit"
              type="submit"
              disabled={busy}
            >
              {busy ? "Aguarde..." : registerMode ? "Criar conta" : "Entrar"}{" "}
              <span aria-hidden="true">→</span>
            </button>
          </form>
          <div className="auth-switch">
            {registerMode ? "Já tem uma conta?" : "Ainda não tem uma conta?"}
            <button
              type="button"
              onClick={() => {
                setError("");
                setRegisterMode(!registerMode);
              }}
            >
              {registerMode ? "Entrar" : "Criar conta"}
            </button>
          </div>
          <div className="auth-footnote">
            <span>✦</span> Um lugar simples para organizar o seu dia.
          </div>
        </div>
      </section>
    </main>
  );
}
