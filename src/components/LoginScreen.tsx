import { useState } from 'react';
import { AlertCircle, LogIn, Music2 } from 'lucide-react';
import { hasSpotifyClientId, loginWithSpotify } from '../lib/auth';

interface LoginScreenProps {
  errorMessage?: string | null;
}

export default function LoginScreen({ errorMessage }: LoginScreenProps) {
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const clientIdReady = hasSpotifyClientId();
  const displayError = localError || errorMessage;

  const handleLoginClick = async () => {
    setLocalError(null);
    setIsRedirecting(true);
    try {
      await loginWithSpotify();
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Nepodařilo se spustit přihlášení.'
      );
      setIsRedirecting(false);
    }
  };

  return (
    <main className="relative min-h-[100dvh] bg-synthik-bg text-synthik-text flex items-center justify-center p-5 overflow-hidden">
      <div className="relative w-full max-w-sm space-y-8 text-center">
        {/* Logo, název a hlavní slogan */}
        <header className="space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-synthik-accent/15 border border-synthik-accent/30 text-synthik-accent shadow-lg shadow-synthik-accent/10">
            <Music2 size={32} />
          </div>
          <h1 className="text-4xl font-bold tracking-tight lowercase text-white">
            synthik
          </h1>
          <p className="text-sm text-synthik-muted leading-relaxed">
            Objevuj nekonečně novou hudbu. <br /> Ukázky napojené přímo na tvé Spotify.
          </p>
        </header>

        {/* Případná chyba z autorizace nebo chybějící konfigurace */}
        {displayError && (
          <div className="flex items-start gap-2.5 text-left text-xs text-red-200 bg-red-500/10 border border-red-500/30 rounded-xl p-3.5">
            <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
            <span>{displayError}</span>
          </div>
        )}

        {!clientIdReady && !displayError && (
          <div className="flex items-start gap-2.5 text-left text-xs text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3.5">
            <AlertCircle size={16} className="text-amber-400 shrink-0 mt-0.5" />
            <span>
              Chybí <code className="font-mono">VITE_SPOTIFY_CLIENT_ID</code> v souboru{' '}
              <code className="font-mono">.env</code> nebo v nastavení Vercelu.
            </span>
          </div>
        )}

        {/* Odemčené tlačítko pro přihlášení přes Spotify OAuth 2.0 PKCE */}
        <div>
          <button
            type="button"
            onClick={handleLoginClick}
            disabled={!clientIdReady || isRedirecting}
            className="w-full py-3.5 px-5 rounded-full bg-synthik-accent hover:bg-synthik-accent-hover active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-synthik-accent/25 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <LogIn size={16} />
            {isRedirecting ? 'Přesměrovávám na Spotify…' : 'Přihlásit se přes Spotify'}
          </button>
        </div>
      </div>
    </main>
  );
}
