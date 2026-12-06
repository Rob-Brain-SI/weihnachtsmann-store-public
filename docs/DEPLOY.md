# Deploy auf Cloudflare Pages

Erst nach Daniels Freigabe. Alles hier macht Daniel im Cloudflare-Dashboard (Konto, Passwort), die KI bereitet nur vor.

## Ablauf am Mac (Daniel + KI im Browser, ca. 15 Min.)
Voraussetzung: Chrome mit Claude-Erweiterung, bei Cloudflare und GitHub eingeloggt.
1. KI: Site anlegen (Free) → zeigt zwei Nameserver.
2. **Daniel:** Nameserver beim Domain-Anbieter eintragen (eigenes Login).
3. KI: Email Routing (`post@`, `partner@` → Daniels Postfach; Daniel bestätigt die Zieladresse per Mail).
4. KI: Pages-Projekt anlegen; **Daniel** erlaubt einmal den GitHub-Zugriff.
5. KI: Redirect Rule (Abschnitt 3), KI-Bot-Einstellungen (Abschnitt 4).
6. Warten auf „Aktiv“, dann Vorschau-URL von `aufbau` am Handy ansehen = Freigabe 2.
7. Nach Daniels Ja: `aufbau` → `main`, Custom Domains verbinden, Tests aus Abschnitt 3 und 5.

## 1. Domain zu Cloudflare
1. weihnachtsmann.store als Site in Cloudflare anlegen (Free-Plan), Nameserver beim Registrar umstellen.
2. **E-Mail:** Email → Email Routing einschalten, `post@weihnachtsmann.store` an Daniels Postfach weiterleiten. Zusätzlich `partner@weihnachtsmann.store` für Affiliate-Anmeldungen.

## 2. Pages-Projekt
1. Workers & Pages → Create → Pages → Connect to Git → `Rob-Brain-SI/weihnachtsmann-store`.
2. Production branch: `main`. Build command: `npm run build:release`. Output: `dist`.
3. Umgebungsvariablen: `NODE_VERSION=22`. (`RELEASE=1` setzt `build:release` selbst.)
4. Preview deployments: an. Für Vorschau-Branches als Build command `npm run build` eintragen (Entwürfe sichtbar, alles `noindex`).
5. Custom domains: `www.weihnachtsmann.store` (Hauptadresse) und `weihnachtsmann.store`.

## 3. Weiterleitung ohne www → www MIT Pfad (wichtig)
Bei xmasgift.shop ging der Pfad verloren, die Netzwerke fanden das Impressum nicht und lehnten ab.

Rules → Redirect Rules → Create rule:
- When: `Hostname equals weihnachtsmann.store`
- Then: Dynamic redirect, Expression `concat("https://www.weihnachtsmann.store", http.request.uri.path)`, Status 301, **Preserve query string** an.

Test vor jeder Bewerbung:
```
curl -sI https://weihnachtsmann.store/impressum/ | grep -i location
# muss https://www.weihnachtsmann.store/impressum/ zeigen
```

## 4. KI-Bots zulassen
Security → Settings → Bot traffic → AI bot policies: Search, Agent, Training = **Allow**. „Managed robots.txt“ **aus**. Bot Fight Mode **aus**.
```
curl -s https://www.weihnachtsmann.store/robots.txt | head -5        # unsere Datei
curl -sI -A "ClaudeBot" https://www.weihnachtsmann.store/llms.txt    # 200, nicht 403
```

## 5. Nach dem Livegang
1. `/llms.txt`, `/llms-full.txt`, `/catalog.json`, `/welten/geschenke-fuer-mama.md`, `/impressum/` → alle 200.
2. IndexNow: Schlüssel ist angelegt (`site.json → indexNowKey`, Datei in `public/`). Nach dem Deploy `npm run indexnow`.
3. Google Search Console: Domain per DNS-TXT bestätigen, Sitemap `https://www.weihnachtsmann.store/sitemap-index.xml` einreichen.
4. Bing Webmaster Tools: „Import from Google Search Console“.
5. Cloudflare-DPA im Konto akzeptieren.

## Abnahme vor dem Livegang
- [ ] `npm run build:release` ohne Fehler (enthält den Abnahme-Check)
- [ ] `npm run check-links` auf dem Mac oder per GitHub Action: keine toten Links
- [ ] Handy: Szene, Tür, Diele, ein Raum, Finder, Geschenkliste durchklicken
- [ ] Impressum und Datenschutz von der Gestoría gegenlesen lassen
- [ ] Weiterleitung ohne www mit Pfad getestet
- [ ] KI-Bot-Einstellungen geprüft
