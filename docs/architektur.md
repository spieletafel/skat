# Aufbau der Software

Die App ist eine Webseite ohne Build-Schritt. Sie besteht aus HTML, CSS und ES-Modulen. Die Spiellogik ist vollständig von der Oberfläche getrennt.

## Schichten

| Schicht | Datei | Aufgabe |
| --- | --- | --- |
| Logik | `js/game.js` | Spieleinträge, Spielwerte, Stand, Turnierwertung, Verlauf, Speichern. Keine Abhängigkeit zum DOM |
| Oberfläche | `js/app.js` | Zeichnet den Zustand, nimmt Eingaben entgegen, ruft die Logik auf, speichert |
| Darstellung | `css/style.css` | Layout, Farben, Responsive-Regeln, Dark Mode |
| Struktur | `index.html` | Startseite, Spielansicht, Endstand, Bestätigungsdialog |
| Offline | `sw.js`, `manifest.webmanifest` | Service Worker und Installation |

## Ereignisse

Ein Spiel ist eine Liste von Spieleinträgen (`state.spiele`). Jede Aktion hängt einen Eintrag an, ändert einen oder entfernt einen. Der Stand wird bei jeder Anzeige aus der Liste berechnet (`stand`). „Letzte Aktion“ entfernt den letzten Eintrag.

Ein Eintrag enthält nur Eingaben: Alleinspieler, Spiel, Mit oder Ohne, Spitzen, Handspiel, Ouvert, Gewinnstufe, Ergebnis und Reizwert. Spielwert und Punkte werden nicht gespeichert, sondern bei jeder Anzeige neu berechnet. So bleiben Korrekturen konsistent.

## Ablauf einer Aktion

1. Die Oberfläche ruft eine Aktion aus `game.js` auf, zum Beispiel `eintragen(state, eingabe)`.
2. Die Aktion prüft die Eingabe und gibt ein neues Zustandsobjekt zurück. Ungültige Eingaben werfen einen `RangeError` mit deutscher Meldung.
3. `app.js` speichert den Zustand und zeichnet den Bildschirm neu. Fehler erscheinen als kurzer Hinweis.

Die Vorschau der Eingabe nutzt dieselbe Prüfung (`vorschau`). Sie zeigt bei unvollständigen Angaben die fehlende Angabe.

## Speicher

- Schlüssel im `localStorage`: `skat-zaehler:v1`.
- Beschädigte Daten werden per `try/catch` verworfen. Die App stürzt dadurch nicht ab, und der Schlüssel wird gelöscht.
- Die Spieldaten bleiben im Browser des Geräts. Es gibt keinen Server.

## Rechenschritte

`verlauf(state)` erzeugt pro Spiel genau einen Schritt mit Titel, Rechenweg, Veränderung und Zwischenstand. Der neueste Schritt steht oben.

## Oberfläche

- Der Bildschirm wird bei jeder Änderung komplett neu gezeichnet. Der DOM hält keinen eigenen Spielstand.
- Nur der Eingabe-Entwurf liegt als Variable in `app.js`. Der fokussierte Bedienknopf bleibt nach dem Neuzeichnen fokussiert (über `data-key`).
- Das Halten der Spitzen-Knöpfe wiederholt den Schritt nach 400 ms, alle 90 ms.
- Ab 960 px Breite steht der Verlauf neben dem Stand. Darunter ist er aufklappbar.

## Service Worker

`sw.js` liefert zuerst aus dem Netz und fällt auf den Cache zurück. Die Konstante `CACHE` bestimmt den Namen des Caches. Beim Aktivieren werden nur die eigenen alten Caches gelöscht (`PREFIX`), denn alle Apps der Spieletafel teilen sich auf derselben Adresse einen Cache-Speicher. Den Namen erhöht man bei jeder Änderung an den App-Dateien, damit keine alte Version im Cache bleibt.

## Tests

- `npm test` führt die Logiktests mit dem Node-Test-Runner aus (`test/game.test.js`).
- Die Oberfläche wird manuell oder mit einem Browser-Test im Browser geprüft. Solche Tests liegen bewusst nicht im Repository.
