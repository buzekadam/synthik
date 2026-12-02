// Komunikace se Spotify Web API (v milníku T5 pouze načtení profilu uživatele)

import { getValidToken, logout } from './auth';

const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';

export interface SpotifyImage {
  url: string;
  width: number | null;
  height: number | null;
}

export interface SpotifyUser {
  id: string;
  display_name: string | null;
  email?: string;
  country?: string;
  product?: 'premium' | 'free' | 'open' | string;
  images?: SpotifyImage[];
  external_urls?: {
    spotify: string;
  };
}

/**
 * Načte profil aktuálně přihlášeného uživatele z endpointu GET /v1/me.
 */
export async function getCurrentUser(): Promise<SpotifyUser> {
  const token = await getValidToken();
  if (!token) {
    throw new Error('Uživatel není přihlášen.');
  }

  const response = await fetch(`${SPOTIFY_API_BASE}/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (response.status === 401) {
    logout();
    throw new Error('Přihlášení vypršelo. Přihlas se prosím znovu.');
  }

  if (response.status === 403) {
    throw new Error(
      'Přístup odepřen (403). V Development Mode musí být tvůj Spotify účet přidaný v User Managementu aplikace.'
    );
  }

  if (!response.ok) {
    throw new Error(`Chyba při komunikaci se Spotify API (${response.status}).`);
  }

  return (await response.json()) as SpotifyUser;
}
