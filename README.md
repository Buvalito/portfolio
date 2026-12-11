# Portfolio (PWA)

Persoonlijke portfolio-app. Alle gegevens blijven op het toestel (localStorage).

## Structuur

| Bestand | Inhoud |
|---|---|
| `index.html` | Pagina-opbouw en meta-tags |
| `css/style.css` | Alle styling |
| `js/data.js` | Presets (`PRE`), crypto-iconen, logo's, merkkleuren |
| `js/prices.js` | Koersen ophalen (Bitvavo/Coinbase, Yahoo/Stooq) |
| `js/app.js` | Logica: berekeningen, overzicht, schermen, acties |
| `manifest.webmanifest` | Naam, icoon en kleuren van de geïnstalleerde app |
| `sw.js` | Service worker (offline) |
| `icons/` | App-iconen |

## Online zetten (HTTPS is verplicht voor installeren)

Zet de hele map op een statische host, bijvoorbeeld GitHub Pages, Netlify of Cloudflare Pages.
De paden zijn relatief, dus een submap (`gebruiker.github.io/portfolio/`) werkt ook.

## Installeren

- **iPhone (Safari):** Deel-knop, dan "Zet op beginscherm".
- **Android (Chrome):** menu, dan "App installeren".

## Gegevens verhuizen

localStorage hoort bij één adres. Op de nieuwe plek begin je dus leeg:
download in de oude versie via het menu (⋯) een back-up en importeer die in de geïnstalleerde app.

## Wijzigingen doorvoeren

De service worker toont eerst de gecachte versie en ververst op de achtergrond:
een wijziging zie je na één keer openen en sluiten. Bij een grote omslag: verhoog `VERSION` in `sw.js`.
Nieuw bestand toegevoegd? Zet het ook in de lijst `SHELL` in `sw.js`.
