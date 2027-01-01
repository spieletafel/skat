# Skat-Zähler

Eine responsive Web-App (PWA) zum Zählen der Punkte beim Skat nach der Internationalen Skatordnung (ISkO). Für 3 oder 4 Spieler, auf Handy, Tablet und Desktop. Nach dem ersten Laden funktioniert sie auch offline und lässt sich auf dem Startbildschirm installieren.

Live-Version: <https://spieletafel.github.io/skat/> (siehe [Veröffentlichung](docs/veroeffentlichen.md)).

## Funktionen

- **3 oder 4 Spieler** in Sitzreihenfolge, optional mit Namen (max. 20 Zeichen). Jeder Sitz hat eine feste Farbe
- **Spiel eintragen:** Alleinspieler, Farbe, Grand oder Null, Mit oder Ohne mit Spitzen, Handspiel, Ouvert, Gewinnstufe, Ergebnis und optional der Reizwert
- **Rechnung vorab:** Die Vorschau zeigt Rechenweg, Spielwert und Punkte, bevor man eintragt
- **Überreizen** wird erkannt, wenn der Spielwert unter dem Reizwert liegt. Bei Skat-Spielen wählt man vor Spielbeginn zwischen ISkO (Standard) und „Immer verloren“.
- **Zwei Wertungen:** Spielpunkte (Standard) oder Turnierwertung nach ISkO 6.3
- **Ziel:** ohne Ziel, 10 oder 20 Runden. Eine Runde hat so viele Spiele, wie Spieler am Tisch sind
- **Rechenschritte:** Jedes Spiel steht mit Rechenweg, Veränderung und Zwischenstand. Neueste zuerst. Auf großen Bildschirmen neben dem Stand
- **Korrigieren, löschen, zurücknehmen:** Ein Eintrag lässt sich ändern oder entfernen. Die letzte Aktion lässt sich zurücknehmen
- **Endstand** mit Rangliste und Zahlen je Spieler, mit Rückspiel
- **Automatisches Speichern** im Browser, auch nach dem Neuladen
- Hell und dunkel (folgt der Systemeinstellung)

## Punkteregeln

| Ereignis | Punkte |
| --- | --- |
| Gewonnenes Spiel | Spielwert = Grundwert × (Spitzen + Gewinnstufe) |
| Verlorenes Spiel | −2 × Spielwert (Alleinspieler) |
| Gegenspieler | nichts (Spielpunkte) oder je verlorenem Spiel des Alleinspielers, bei dem sie zur Gegenpartei gehörten, +40 bzw. +30 (Turnierwertung). Am Vierertisch erhält der Ausgesetzte nichts. |
| Turnierwertung | Spielpunkte, dazu ±50 je eigenem gewonnenen oder verlorenen Spiel |

Grundwerte: Karo 9, Herz 10, Pik 11, Kreuz 12, Grand 24. Null hat feste Werte: 23, Hand 35, ouvert 46, ouvert Hand 59. Die vollständige Umsetzung, Beispiele und offene Punkte stehen in [docs/regeln.md](docs/regeln.md).

## Starten

Die App besteht aus statischen Dateien ohne Build-Schritt.

```bash
npm start            # startet einen lokalen Server auf http://localhost:8080
```

Oder mit einem beliebigen Webserver, zum Beispiel `python3 -m http.server 8080`.

### Auf dem Handy installieren

Die Installation als App und der Offline-Betrieb (Service Worker) brauchen einen **sicheren Kontext**: HTTPS oder `localhost`. Über `http://<IP>` im lokalen Netz funktioniert die App, aber ohne Offline-Betrieb und ohne Installation.

- **iPhone/iPad (Safari):** Teilen → „Zum Home-Bildschirm“
- **Android (Chrome):** Menü → „App installieren“

## Tests

Die Spiellogik liegt in `js/game.js` und hat keine Abhängigkeit zur Oberfläche. Tests laufen mit dem eingebauten Test-Runner von Node.js (≥ 18):

```bash
npm test
```

Auf GitHub laufen die Tests bei jedem Push (`.github/workflows/test.yml`).

## Dokumentation

| Datei | Inhalt |
| --- | --- |
| [README.md](README.md) | Überblick, Start, Tests, Dateien |
| [docs/regeln.md](docs/regeln.md) | Umsetzung der Skatregeln, Beispiele, offene Punkte |
| [docs/veroeffentlichen.md](docs/veroeffentlichen.md) | Veröffentlichung als GitHub Pages |
| [docs/architektur.md](docs/architektur.md) | Aufbau der Software, Ereignisse, Speicher, Service Worker |

## Dateien

| Datei | Zweck |
| --- | --- |
| `index.html` | Oberfläche: Startseite, Spielansicht, Endstand, Bestätigungsdialog |
| `css/style.css` | Layout, Farben, Responsive-Regeln, Dark Mode |
| `js/game.js` | Spiellogik: Spielwerte, Gewinnstufen, Überreizen, Stand, Turnierwertung, Verlauf, Speichern |
| `js/app.js` | Verbindung von Oberfläche und Logik, Speichern im `localStorage` |
| `sw.js` | Service Worker für den Offline-Betrieb |
| `manifest.webmanifest` | Installations-Metadaten (Name, Icons, Farben) |
| `icons/` | App-Icons (SVG und PNG) |
| `test/game.test.js` | Tests für die Spielregeln und die Turnierwertung |
| `docs/` | Ausführliche Dokumentation |
| `LICENSE` | MIT-Lizenz |

## Bekannte Grenzen

- Schneider und Schwarz werden nicht aus den Augen berechnet. Die Gewinnstufe wählt der Nutzer.
- Kontra, Re, Bock, Ramsch und Ansagefehler sind nicht enthalten. Am Vierertisch im Turniermodus wird bei jedem Spiel der Ausgesetzte angegeben.
- Die Fassung der ISkO ist November 2018. Offene Punkte stehen in [docs/regeln.md](docs/regeln.md).

## Marke und Hinweis

„Skat“ ist ein Kartenspiel. Diese App ist ein **inoffizielles** Hilfsmittel zum Zählen der Punkte. Sie wurde nicht vom Verband oder einem Hersteller entwickelt, geprüft oder unterstützt. Die App ist unter der MIT-Lizenz veröffentlicht (siehe `LICENSE`).
