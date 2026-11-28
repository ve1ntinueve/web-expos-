# Web-Exposé

Eigenes interaktives Web-Exposé: Objektdaten kommen live über die onOffice API,
dazu eine interaktive Lagekarte (OpenStreetMap/MapLibre) mit einem
Filter-Widget (Schulen, Kitas, ÖPNV, Supermärkte, Ärzte, Restaurants). Jeder
View und jeder Filter-Klick wird als Aktivität am onOffice-Adressdatensatz
protokolliert und zusätzlich in Supabase gesammelt für eine aggregierte
Übersicht über alle Exposés.

## Setup

```bash
npm install
cp .env.example .env.local
```

`.env.local` ausfüllen:

- `SUPABASE_URL` / `SUPABASE_ANON_KEY` - bereits vorausgefüllt (Projekt `web-expose`)
- `ONOFFICE_API_TOKEN` / `ONOFFICE_API_SECRET` - API-Benutzer in onOffice unter
  *Extras → Einstellungen → Benutzer → API-Benutzer* anlegen, Rechte für
  Module `estate`, `estatefile`, `activity` vergeben
- `ADMIN_SECRET` - frei wählbares Passwort, schützt das Anlegen neuer Links
- `DASHBOARD_SECRET` - frei wählbares Passwort für `/dashboard`
- `APP_BASE_URL` - Basis-URL der App (lokal `http://localhost:3000`, auf
  Netlify die Projekt-URL)

```bash
npm run dev
```

## Einen Expose-Link erzeugen

```bash
curl -X POST http://localhost:3000/api/admin/create-link \
  -H "Content-Type: application/json" \
  -H "x-admin-secret: $ADMIN_SECRET" \
  -d '{"estateId": "123", "addressId": "456", "recipientLabel": "Familie Schmidt"}'
```

Antwort enthält den fertigen Link, z.B. `http://localhost:3000/e/a8f3k2ab`.

## Bekannte offene Punkte

- Die Feldnamen für `createActivity` (relatedAddress/relatedEstate) in
  `src/lib/onoffice.ts` sind ein erster Entwurf - gegen den echten
  API-Benutzer/Account testen und ggf. anpassen.
- `ESTATE_FIELDS` in `src/lib/onoffice.ts` nach Bedarf erweitern/kürzen.
- Kartenkacheln: `https://tiles.openfreemap.org/styles/liberty` (kostenlos,
  kein API-Key nötig). Bei Bedarf gegen einen eigenen Tile-Server tauschen.
- Overpass-API hat ein öffentliches Rate-Limit - für produktiven Einsatz
  ggf. einen eigenen Overpass-Endpunkt oder Caching einplanen.
