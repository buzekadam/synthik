import { useEffect, useRef, useState } from 'react';
import { getValidToken, handleSpotifyCallback, logout } from './lib/auth';
import { getCurrentUser, type SpotifyUser } from './lib/spotify';
import LoginScreen from './components/LoginScreen';
import ProfileCard from './components/ProfileCard';

type AuthStatus = 'loading' | 'unauthenticated' | 'authenticated';

export default function App() {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<SpotifyUser | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const initStarted = useRef(false);

  useEffect(() => {
    // Pojistka proti dvojitému spuštění v React StrictMode při výměně jednorázového OAuth kódu
    if (initStarted.current) return;
    initStarted.current = true;

    const initializeAuth = async () => {
      try {
        // 1. Pokud se uživatel právě vrátil ze Spotify na /callback, vyměníme code za token
        await handleSpotifyCallback();

        // 2. Zkontrolujeme, zda máme v localStorage platný (případně obnovený) token
        const token = await getValidToken();
        if (!token) {
          setStatus('unauthenticated');
          return;
        }

        // 3. Načteme profil přihlášeného uživatele z GET /v1/me
        const profile = await getCurrentUser();
        setUser(profile);
        setStatus('authenticated');
      } catch (err) {
        logout();
        setAuthError(
          err instanceof Error ? err.message : 'Přihlášení se nezdařilo.'
        );
        setStatus('unauthenticated');
      }
    };

    initializeAuth();
  }, []);

  const handleLogout = () => {
    logout();
    setUser(null);
    setAuthError(null);
    setStatus('unauthenticated');
  };

  if (status === 'loading') {
    return (
      <main className="min-h-[100dvh] bg-synthik-bg text-synthik-muted flex flex-col items-center justify-center p-5 gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-synthik-accent border-t-transparent animate-spin" />
        <p className="text-sm">Ověřuji přihlášení ke Spotify…</p>
      </main>
    );
  }

  if (status === 'authenticated' && user) {
    return <ProfileCard user={user} onLogout={handleLogout} />;
  }

  return <LoginScreen errorMessage={authError} />;
}
