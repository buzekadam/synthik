# Synthik

**Synthik** je webová aplikace pro vertikální objevování hudby (ve stylu krátkých hudebních ukázek) napojená na Spotify Web API.

## Použité technologie

- **React 18** + **TypeScript**
- **Vite** (vývojový server a produkční build)
- **Tailwind CSS** (tmavý responzivní design)
- **Lucide React** (ikony)
- **Spotify Web API + OAuth 2.0 PKCE** (přihlášení čistě z prohlížeče bez backendu)

## Lokální spuštění

1. Nainstaluj závislosti:
   ```bash
   npm install
   ```

2. Vytvoř soubor `.env` podle vzoru `.env.example` a doplň své Spotify Client ID ze Spotify Developer Dashboardu:
   ```bash
   cp .env.example .env
   ```
   V `.env` nastav:
   ```env
   VITE_SPOTIFY_CLIENT_ID=your_spotify_client_id_here
   ```
   Ve Spotify Developer Dashboardu přidej mezi **Redirect URIs**:
   - `http://127.0.0.1:5173/callback` (pro lokální vývoj)
   - `<tvoje-vercel-url>/callback` (pro produkční nasazení)

3. Spusť vývojový server (`http://127.0.0.1:5173`):
   ```bash
   npm run dev
   ```

## Produkční build (Vercel)

```bash
npm run build
```
Výstupní statické soubory se vygenerují do složky `dist/`. Soubor `vercel.json` zajišťuje přesměrování SPA rout (včetně `/callback`) na `/index.html`. Na Vercelu je potřeba v nastavení projektu přidat proměnnou prostředí `VITE_SPOTIFY_CLIENT_ID`.

## Aktuální stav projektu

- **Dokončeno:**
  - **Fáze T4 – Příprava a prostředí:** Založen čistý React + TypeScript + Vite + Tailwind projekt, konfigurace prostředí a deploy na Vercel.
  - **Fáze T5 – Napojení na Spotify / Autentizace:** Přihlášení přes Spotify účet (OAuth 2.0), uložení tokenu a zobrazení profilu s odhlášením.
- **Další krok (T6):** Napojení na Spotify `/v1/search` endpoint pro získávání skladeb dle žánrů.
