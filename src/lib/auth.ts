// Spotify OAuth 2.0 s PKCE (Proof Key for Code Exchange)
// Umožňuje bezpečné přihlášení čistě v prohlížeči bez vlastního backendu a Client Secret.

const SPOTIFY_AUTH_URL = 'https://accounts.spotify.com/authorize';
const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';

const CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID;
const SCOPES = ['user-read-private', 'user-read-email'];

const TOKEN_STORAGE_KEY = 'synthik_spotify_token';
const VERIFIER_STORAGE_KEY = 'synthik_pkce_verifier';

export interface StoredToken {
  access_token: string;
  token_type: string;
  refresh_token?: string;
  expires_at: number; // Čas vypršení v milisekundách (epoch)
}

interface SpotifyTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
}

/**
 * Sestaví dynamickou návratovou adresu pro lokální běh i Vercel produkci.
 */
export function getRedirectUri(): string {
  return `${window.location.origin}/callback`;
}

/**
 * Ověří, zda je v prostředí (.env / Vercel) nastavené reálné Client ID.
 */
export function hasSpotifyClientId(): boolean {
  return Boolean(
    CLIENT_ID &&
      CLIENT_ID.trim().length > 0 &&
      CLIENT_ID !== 'your_spotify_client_id_here'
  );
}

/**
 * Vygeneruje náhodný PKCE code_verifier (43–128 znaků).
 */
function generateCodeVerifier(length = 64): string {
  const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  const randomValues = new Uint8Array(length);
  window.crypto.getRandomValues(randomValues);
  return Array.from(randomValues, (v) => charset[v % charset.length]).join('');
}

/**
 * Vypočítá SHA-256 hash z verifieru a převede ho na Base64URL (code_challenge).
 */
async function generateCodeChallenge(verifier: string): Promise<string> {
  const data = new TextEncoder().encode(verifier);
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Spustí přihlášení přesměrováním uživatele na přihlašovací stránku Spotify.
 */
export async function loginWithSpotify(): Promise<void> {
  if (!hasSpotifyClientId()) {
    throw new Error('Chybí VITE_SPOTIFY_CLIENT_ID v proměnných prostředí.');
  }

  const verifier = generateCodeVerifier();
  const challenge = await generateCodeChallenge(verifier);

  // Verifier musíme uložit před opuštěním stránky, po návratu ho potřebujeme na ověření
  localStorage.setItem(VERIFIER_STORAGE_KEY, verifier);

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: CLIENT_ID,
    scope: SCOPES.join(' '),
    code_challenge_method: 'S256',
    code_challenge: challenge,
    redirect_uri: getRedirectUri(),
  });

  window.location.href = `${SPOTIFY_AUTH_URL}?${params.toString()}`;
}

/**
 * Uloží token do localStorage včetně vypočítaného času expirace.
 */
function saveToken(
  data: SpotifyTokenResponse,
  fallbackRefreshToken?: string
): StoredToken {
  const stored: StoredToken = {
    access_token: data.access_token,
    token_type: data.token_type,
    refresh_token: data.refresh_token || fallbackRefreshToken,
    expires_at: Date.now() + data.expires_in * 1000,
  };
  localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(stored));
  return stored;
}

export function getStoredToken(): StoredToken | null {
  try {
    const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredToken>;
    if (
      typeof parsed?.access_token !== 'string' ||
      typeof parsed?.expires_at !== 'number' ||
      Number.isNaN(parsed.expires_at)
    ) {
      return null;
    }
    return parsed as StoredToken;
  } catch {
    return null;
  }
}

export function logout(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(VERIFIER_STORAGE_KEY);
}

let inFlightCallback: Promise<StoredToken | null> | null = null;

/**
 * Zpracuje návrat ze Spotify na /callback a vymění jednorázový code za access_token.
 */
export async function handleSpotifyCallback(): Promise<StoredToken | null> {
  if (inFlightCallback) return inFlightCallback;

  inFlightCallback = (async () => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get('error');
    const code = params.get('code');

    if (error) {
      localStorage.removeItem(VERIFIER_STORAGE_KEY);
      window.history.replaceState({}, '', '/');
      throw new Error(
        error === 'access_denied'
          ? 'Přihlášení přes Spotify bylo zrušeno.'
          : `Chyba autorizace Spotify: ${error}`
      );
    }

    if (!code) {
      if (window.location.pathname === '/callback') {
        window.history.replaceState({}, '', '/');
      }
      return null;
    }

    const verifier = localStorage.getItem(VERIFIER_STORAGE_KEY);
    // Vyčistíme URL i verifier hned, aby se jednorázový code nepoužil podruhé
    localStorage.removeItem(VERIFIER_STORAGE_KEY);
    window.history.replaceState({}, '', '/');

    if (!verifier) {
      throw new Error('Chybí PKCE ověřovací klíč. Zkus se přihlásit znovu.');
    }

    const body = new URLSearchParams({
      client_id: CLIENT_ID,
      grant_type: 'authorization_code',
      code,
      redirect_uri: getRedirectUri(),
      code_verifier: verifier,
    });

    const response = await fetch(SPOTIFY_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    if (!response.ok) {
      throw new Error('Nepodařilo se získat přístupový token ze Spotify.');
    }

    const tokenData = (await response.json()) as SpotifyTokenResponse;
    return saveToken(tokenData);
  })();

  try {
    return await inFlightCallback;
  } finally {
    inFlightCallback = null;
  }
}

let inFlightRefresh: Promise<StoredToken | null> | null = null;

/**
 * Obnoví vypršelý access_token pomocí refresh_tokenu.
 */
export async function refreshAccessToken(): Promise<StoredToken | null> {
  if (inFlightRefresh) return inFlightRefresh;

  inFlightRefresh = (async () => {
    const current = getStoredToken();
    if (!current?.refresh_token) {
      logout();
      return null;
    }

    const body = new URLSearchParams({
      client_id: CLIENT_ID,
      grant_type: 'refresh_token',
      refresh_token: current.refresh_token,
    });

    try {
      const response = await fetch(SPOTIFY_TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });

      if (!response.ok) {
        logout();
        return null;
      }

      const tokenData = (await response.json()) as SpotifyTokenResponse;
      return saveToken(tokenData, current.refresh_token);
    } catch {
      return null;
    }
  })();

  try {
    return await inFlightRefresh;
  } finally {
    inFlightRefresh = null;
  }
}

/**
 * Vrátí platný access_token; pokud za chvíli vyprší (rezerva 60 s), automaticky ho obnoví.
 */
export async function getValidToken(): Promise<string | null> {
  const stored = getStoredToken();
  if (!stored) return null;

  const isExpiringSoon = Date.now() >= stored.expires_at - 60_000;
  if (!isExpiringSoon) {
    return stored.access_token;
  }

  const refreshed = await refreshAccessToken();
  return refreshed ? refreshed.access_token : null;
}
