# weihnachtsmann.store – Projektregeln für jede KI-Sitzung

Deutschsprachiger Weihnachtsgeschenk-Führer für DACH („Der Geschenkführer ohne Amazon“). Kein Shop: Affiliate-Links führen direkt zu Herstellern, Manufakturen, Familienbetrieben und Fachhändlern. Betreiber: Daniel Schindler. Die KI ist Projektleiter und Entwickler, Daniel gibt frei.

Stand und nächste Schritte stehen im claude.ai-Projekt in `claude/STATUS.md`. Zuerst dort lesen.

## Harte Regeln

1. **Nie Amazon** verlinken (validate.mjs bricht ab).
2. **Nichts erfinden:** keine Rabatte, Streichpreise, Bewertungen, Sterne, Lieferfristen, Siegel, Produktfotos. „Manufaktur“, „Familienbetrieb“, „nachhaltig“ nur, wenn die Marke es selbst angibt.
3. **Preis nur mit Prüfdatum** (`price` + `priceCheckedAt`), als Endpreis in Euro inkl. MwSt. ohne Versand. Sonst zeigt die Seite „Preis ansehen“.
4. **Jedes Produkt braucht `recipients`** (Geschenk-Finder) und eigenen Text in `what` (was es ist) und `why` (warum ausgewählt). Keine Herstellertexte kopieren.
5. **Entwurf vs. geprüft:** Neue Produkte sind `status: "entwurf"`. Erst wenn Link und Angaben im Shop der Marke geprüft sind: `npm run add -- check <id>`. Die Live-Version (`RELEASE=1`) zeigt nur geprüfte Produkte.
6. **Werbelinks kennzeichnen:** „Anzeige“ erscheint automatisch, sobald `brands.json → affiliate.status` auf `approved` steht. Hinweis in Guide, Fußzeile und `/werbehinweis/` nicht entfernen.
7. **Alkohol:** `age: 16` (Bier, Wein) oder `18` (Spirituosen) setzen. Die Seite zeigt dann den Jugendschutz-Hinweis.
8. **Bilder:** nur freigegebene Bilder aus Partner-Feeds oder KI-Stimmungsbilder, die kein echtes Produkt nachbauen. Ablage `public/images/…`, nie Hotlinking.
9. **Ehrlicher Ton:** „Eine KI recherchiert, Daniel wählt aus.“ Nie „handverlesen“, „von Menschen, nicht von Algorithmen“, „getestet“.
10. **Nichts veröffentlichen, deployen, abschicken oder in Daniels Namen versenden ohne sein Ja.** Konten und Passwörter macht Daniel selbst.
11. **Überall www** (`https://www.weihnachtsmann.store`). Weiterleitung ohne www muss den Pfad erhalten (docs/DEPLOY.md).
12. Deutsch mit „du“. Auf Genitiv und Artikel bei Markennamen achten („bei Zotter ansehen“, nicht „Zotters Seite“).

## Technik

Astro 7, statisch, Cloudflare Pages. Node 22. Kein Backend, keine Cookies, kein Tracking.

```
src/data/*.json        alle Inhalte (einzige Stelle zum Pflegen)
src/lib/data.ts        Datenzugriff, Preislogik, RELEASE-Filter, automatische Räume
src/lib/links.mjs      Ziel der /go/-Links (Build und _redirects nutzen dieselbe Logik)
src/lib/agent.ts       llms.txt, llms-full.txt, catalog.json, Markdown je Raum
src/components/Scene.astro   Einstiegsszene (SVG/CSS + Schnee-Canvas, Veo-Video-Slot)
src/components/Hall.astro    Diele mit den Türen (Räume)
src/styles/scene.css   Szene + Diele · src/styles/global.css alles andere
public/scripts/        gift-finder.js, giftlist.js, countdown.js (ohne Build-Schritt)
scripts/               validate, add, check-links, abnahme, indexnow
docs/                  DEPLOY, VEO-PROMPTS, BEWERBUNGEN
```

Befehle:

| Befehl | Zweck |
|---|---|
| `npm run dev` | lokal entwickeln |
| `npm run build` | Vorschau-Build: Entwürfe sichtbar und markiert, alle Seiten `noindex` |
| `npm run build:release` | Live-Build: nur geprüfte Produkte, danach Abnahme-Check |
| `npm run validate` | Daten prüfen, `public/_redirects` erzeugen (läuft vor jedem Build) |
| `npm run add -- …` | Produkte, Marken, Preise, Deals pflegen (siehe unten) |
| `npm run check-links` | alle Links prüfen (braucht freies Internet: Mac oder GitHub Actions) |
| `npm run indexnow` | nach dem Deploy URLs an IndexNow melden |
| `npm run preischeck` | Preise mit den Shops vergleichen → `docs/PREISCHECK.md` (täglich im Nov/Dez per Action, öffnet einen PR) |
| `npm run bewerbungen` | Programm-Tabelle in `docs/BEWERBUNGEN.md` aus `brands.json` neu erzeugen |

## Daten

**`products.json`** – ein Eintrag pro Geschenk
`id` (a–z, 0–9, -) · `brand` (slug aus brands.json) · `name` · `kind` (`produkt` | `sammlung` = Auswahl aus dem Sortiment) · `url` (Seite im Shop der Marke) · `price`, `priceFrom`, `priceCheckedAt` · `recipients[]` (Pflicht, Schlüssel aus finder.json) · `interests[]` · `art` (Symbolbild, siehe Icon.astro) · `image` (`/images/…` oder leer) · `instant` (Gutschein per E-Mail) · `age` (16/18/null) · `status` (`entwurf` | `geprueft`) · `urlCheckedAt` · `what` · `why` · optional `note`, `affiliateUrl` (fester Werbelink für dieses Produkt)

**`guides.json`** – ein Eintrag pro Raum (Geschenkwelt)
`slug` · `room` (Raumname) · `short` (Türschild) · `group` (`empfaenger` | `thema` | `budget`) · `icon` · `color` · `h1`, `title`, `description` · `finder` · `intro[]` · `picks[{product, why?}]` · `auto` (optional: `maxPrice`, `minPrice`, `instant` füllt den Raum automatisch aus geprüften Daten) · `tips[]` · `faq[[Frage, Antwort]]` (mind. 3, formuliert wie Fragen an einen KI-Assistenten) · `updated`

**`brands.json`** – Marken mit Partnerprogramm
`slug`, `name`, `url`, `country`, `kind` (`hersteller` | `manufaktur` | `familienbetrieb` | `fachhaendler` | `marktplatz` | `secondhand`), `sells`, `categories[]`, `affiliate {network, programId, rate, cookieDays, sourceType (offiziell | drittquelle | unbekannt), source, checkedAt, status (not-applied | applied | approved | rejected | none), deeplink?, note?}`

Weitere: `site.json` (Name, Betreiber, Kontakt, Countdown, Publisher-IDs, Hero-Video), `finder.json` (Empfänger, Budgets, Interessen), `deals.json` (nur mit `source` und `checkedAt`), `home-faq.json`.

## Typische Aufgaben

```bash
# Produkt anlegen (Entwurf) und in Räume legen
npm run add -- product --brand zotter --name "…" --url https://… --recipients mama,partnerin --interests genuss \
  --what "…" --why "…" --art chocolate --rooms feinkost-geschenke,geschenke-fuer-mama
# Link im Shop geprüft → geht live
npm run add -- check <produkt-id>
# Preis geprüft (heute)
npm run add -- price <produkt-id> 24.90
# Marke anlegen / Partnerprogramm zugelassen
npm run add -- brand --name "…" --url https://… --kind manufaktur --sells "…" --network awin --programId 12345 --source https://…
npm run add -- approve <marke>            # Awin: zusätzlich awinId in site.json
npm run add -- approve <marke> "https://…?url={url}"   # anderes Netzwerk: Deeplink-Vorlage
# Black-Friday-Aktion (nur echt, mit Quelle)
npm run add -- deal --brand zotter --text "…" --source https://… --until 2026-11-30
```

Neue Räume und Produkte erscheinen automatisch in Diele, Finder, Sitemap, llms.txt, llms-full.txt, catalog.json und den Markdown-Dateien.

## Git

`main` = von Daniel freigegebener Stand. Gearbeitet wird auf Branches (aktuell `aufbau`). Cloudflare Pages baut pro Branch eine Vorschau, sobald das Repository verbunden ist.

GitHub Actions (`.github/workflows/pruefen.yml`) baut bei jedem Push und prüft auf Arbeits-Branches alle Links. Ergebnis ansehen: `gh run list --branch aufbau`, dann `gh run view <id> --log`. Ein 403 heißt meist nur, dass der Shop Rechenzentren sperrt.

## Arbeitsweise bei neuen Produkten

Produkt-Link, Name und Preis immer von einer Seite im Shop der Marke lesen (WebFetch), nie aus dem Gedächtnis. Rabattierte Preise („statt …“) nicht eintragen, dann lieber „Preis ansehen“. Adventskalender nur bis Ende November aufnehmen. Größere Datenmengen als Skript einspielen und danach `npm run validate` und `npm run bewerbungen` laufen lassen.

## Noch nicht gebaut (geplant)

- Import von Produktdaten, Preisen und Bildern aus Partner-Feeds (Awin Product Feed) nach der Zulassung: `scripts/feed-import.mjs`
- Veo-Clips einbauen (Slot in `site.json → hero` ist fertig)
