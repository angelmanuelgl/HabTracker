import { useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../utils/supabase';
import './login.css';
import habTraLogo from './../assets/icon.svg';

type AuthGateProps = {
  children: ReactNode;
};

export function AuthGate({ children }: AuthGateProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!isMounted) return;
      if (error) setAuthError(error.message);
      setSession(data.session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) return;
      setSession(nextSession);
      setLoading(false);
      setIsSigningIn(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleGoogleLogin() {
    setAuthError(null);
    setIsSigningIn(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      setAuthError(error.message);
      setIsSigningIn(false);
    }
  }

  async function handleLogout() {
    setAuthError(null);
    const { error } = await supabase.auth.signOut();
    if (error) setAuthError(error.message);
  }

  if (loading) {
    return <main className="auth-status" aria-live="polite">Verificando sesión…</main>;
  }

  if (!session) {
    return (
      <main className="login-page">
        <section className="login-card" aria-labelledby="login-title">
          <img
            src={habTraLogo}
            alt="Logo de HabTra"
            className="login-mark"
          />
          <p className="login-eyebrow">HÁBITOS, A TU RITMO</p>
          <h1 id="login-title">Bienvenido a HabTra</h1>
          <p className="login-description">Inicia sesión para guardar tus hábitos y mantener tu progreso sincronizado.</p>
          <button className="google-login-button" type="button" onClick={handleGoogleLogin} disabled={isSigningIn}>
            <GoogleMark />
            <span>{isSigningIn ? 'Conectando…' : 'Continuar con Google'}</span>
          </button>
          {authError && <p className="login-error" role="alert">{authError}</p>}
          <p className="login-footnote">Tu progreso personal, siempre contigo.</p>
        </section>
      </main>
    );
  }

  return (
    <>
      <div className="auth-accountbar">
        <span>{session.user.email}</span>
        <button type="button" onClick={handleLogout}>Cerrar sesión</button>
      </div>
      {authError && <p className="auth-inline-error" role="alert">{authError}</p>}
      {children}
    </>
  );
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="google-mark">
      <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.8 6-15Z" />
      <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.1c-1.8 1.2-4 2-6.8 2-5.2 0-9.6-3.5-11.2-8.2H5.9v5.3A20 20 0 0 0 24 44Z" />
      <path fill="#FBBC05" d="M12.8 27.8a12 12 0 0 1 0-7.6v-5.3H5.9a20 20 0 0 0 0 18.2l6.9-5.3Z" />
      <path fill="#EA4335" d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8A19.4 19.4 0 0 0 24 4 20 20 0 0 0 5.9 14.9l6.9 5.3C14.4 15.5 18.8 12 24 12Z" />
    </svg>
  );
}
