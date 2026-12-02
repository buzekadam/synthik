import { CheckCircle2, Crown, LogOut, Music2, User } from 'lucide-react';
import type { SpotifyUser } from '../lib/spotify';

interface ProfileCardProps {
  user: SpotifyUser;
  onLogout: () => void;
}

export default function ProfileCard({ user, onLogout }: ProfileCardProps) {
  const avatarUrl = user.images?.[0]?.url;
  const displayName = user.display_name || user.id;
  const isPremium = user.product === 'premium';
  const accountLabel = isPremium
    ? 'Spotify Premium'
    : user.product
      ? `Spotify ${user.product}`
      : 'Spotify účet';

  return (
    <main className="min-h-[100dvh] bg-synthik-bg text-synthik-text flex items-center justify-center p-5">
      <div className="w-full max-w-sm space-y-6">
        {/* Minimalistická hlavička */}
        <header className="flex items-center justify-center gap-2 text-white">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-synthik-accent/15 border border-synthik-accent/30 text-synthik-accent">
            <Music2 size={18} />
          </span>
          <span className="text-xl font-bold tracking-tight lowercase">synthik</span>
        </header>

        {/* Karta načteného Spotify profilu */}
        <section className="bg-synthik-card border border-synthik-border rounded-2xl p-6 space-y-6 shadow-xl text-center">
          {/* Fotka profilu nebo náhradní ikona */}
          <div className="flex justify-center">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="w-24 h-24 rounded-full object-cover border-2 border-synthik-accent/60 shadow-lg shadow-synthik-accent/15"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-synthik-surface border-2 border-synthik-border flex items-center justify-center text-synthik-muted">
                <User size={36} />
              </div>
            )}
          </div>

          {/* Jméno a stav účtu */}
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-white">{displayName}</h1>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-synthik-accent/15 text-synthik-accent border border-synthik-accent/30">
              <Crown size={13} />
              <span>{accountLabel}</span>
            </div>

            {user.email && (
              <p className="text-xs text-synthik-muted pt-1">{user.email}</p>
            )}
          </div>

          {/* Potvrzení aktivního spojení se Spotify */}
          <div className="flex items-center justify-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-xl py-2 px-3">
            <CheckCircle2 size={15} />
            <span>Účet úspěšně propojen se Spotify API</span>
          </div>

          {/* Odhlášení */}
          <button
            type="button"
            onClick={onLogout}
            className="w-full py-3 px-4 rounded-full bg-synthik-surface hover:bg-white/10 border border-synthik-border text-sm font-medium text-synthik-text flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut size={16} />
            Odhlásit se
          </button>
        </section>
      </div>
    </main>
  );
}
