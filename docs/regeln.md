# Regeln und ihre Umsetzung

Diese Datei beschreibt, wie die App die Skatregeln umsetzt. Die Logik steht in `js/game.js`, die Tests in `test/game.test.js`.

**Quelle:** Internationale Skatordnung (ISkO), Fassung November 2018, herausgegeben vom Internationalen Skatgericht (<https://dskv.de/app/uploads/sites/18/2020/08/ISKO.pdf>). Abschnittsnummern im Text beziehen sich darauf. Ob es seit dieser Fassung Änderungen gibt, ist offen (siehe unten).

## Ablauf eines Spiels

1. **Einstellungen:** Spielerzahl (3 oder 4), Namen, Ziel (ohne Ziel, 10 oder 20 Runden) und Wertung (Spielpunkte oder Turnierwertung).
2. **Spiel eintragen:** Alleinspieler, Spiel, Mit oder Ohne mit Spitzen, Handspiel oder Ouvert, Gewinnstufe, Ergebnis und optional der Reizwert. Die Rechnung steht schon vor dem Eintragen da.
3. **Runde:** Eine Runde besteht aus so vielen Spielen, wie Spieler am Tisch sind. Jeder Spieler ist einmal Geber (ISkO 3.3.7 und 3.2.14 als Rahmen).
4. **Spielende:** Mit dem Ziel nach der letzten Runde automatisch, sonst über „Spiel beenden“. Danach zeigt die App den Endstand.

## Spielarten (ISkO 2.1.2)

| Spiel | Grundwert | Spitzen | Hinweis |
| --- | --- | --- | --- |
| Karo, Herz, Pik, Kreuz | 9, 10, 11, 12 | 1 bis 11 | Trumpffarbe |
| Grand | 24 | 1 bis 4 | Nur die Buben sind Trumpf (ISkO 2.2.3) |
| Null | fest | keine | Festwerte, siehe unten |

Die Spitzen zählen ab dem Kreuz-Buben in ununterbrochener Reihe (ISkO 2.3.1). „Mit“ heißt, der Alleinspieler hat den Kreuz-Buben, „ohne“ heißt, er fehlt. Die Zahl ist dann die Anzahl der fehlenden Spitzen (ISkO 2.3.2).

## Spielwert

Der Spielwert ist der Grundwert mal die Summe der Fälle:

```
Spielwert = Grundwert × (Spitzen + Gewinnstufe)
```

Das folgt aus ISkO 2.5.3. Die Summe der Fälle ist bei Spielen mit Skataufnahme 2 bis 14 und bei Handspielen 3 bis 18.

Beispiel: Kreuz mit 3, Schneider. `12 × (3 + 2) = 60`.

### Gewinnstufen (ISkO 2.5.1)

| Spielklasse | Stufe | Fälle |
| --- | --- | --- |
| Mit Skat | Spiel einfach | 1 |
| Mit Skat | Schneider | 2 |
| Mit Skat | Schwarz | 3 |
| Handspiel | Spiel einfach | 2 |
| Handspiel | Schneider | 3 |
| Handspiel | Schneider angesagt oder Schwarz | 4 |
| Handspiel | Schneider angesagt und Schwarz | 5 |
| Handspiel | Schwarz angesagt | 6 |
| Ouvert | Offen | 7 |

Die App fragt die Gewinnstufe ab und prüft sie nicht anhand der Augen. Bei einem gewonnenen Spiel wählt man die erreichte Stufe, bei einem verlorenen die angesagte (ISkO 2.5.7). Ein Schneider- oder Schwarz-Ergebnis muss der Nutzer also selbst beurteilen.

### Ouvert

Offene Farb- und Grandspiele sind immer Handspiele und zählen Stufe Offen (7 Fälle). Beispiele aus der ISkO:

- Kreuz ouvert mit zwei: `12 × (2 + 7) = 108` (ISkO 2.5.8)
- Grand ouvert mit vier: `24 × (4 + 7) = 264` (ISkO 2.5.8)

### Null

Null-Spiele haben feste Spielwerte (ISkO 2.4.2):

| Spiel | Spielwert |
| --- | --- |
| Null (mit Skat) | 23 |
| Null Hand | 35 |
| Null ouvert | 46 |
| Null ouvert Hand | 59 |

Ouvert ist bei Null unabhängig von „Hand“ (Null ouvert gibt es auch mit Skataufnahme).

## Gewonnen und verloren

- **Gewonnen:** Der Alleinspieler erhält den Spielwert. Einfach gewonnen hat er mit dem 61. Augen (ISkO 2.5.4). Bei Null gewinnt er, wenn er keinen Stich bekommt (ISkO 2.5.9).
- **Verloren:** Der Spielwert wird doppelt abgeschrieben (ISkO 2.5.11). Der Alleinspieler verliert also `2 × Spielwert`. Bei einem verlorenen Spiel mit Stufe bleibt es bei der angesagten Stufe, sie wird nicht doppelt berechnet (ISkO 2.5.7).

## Überreizen (ISkO 3.6)

Liegt der Spielwert unter dem Reizwert, ist das Spiel überreizt. Der Grundwert wird dann so oft genommen, bis er mindestens den Reizwert erreicht (ISkO 3.6.1). Bei Handspielen gilt das Spiel als verloren und wird doppelt abgeschrieben (ISkO 3.6.3). Bei Skat-Spielen hängt es von der Option „Überreizen“ vor Spielbeginn ab:

```
k = aufgerundet(Reizwert / Grundwert)
Spielwert = Grundwert × k    (Verlust: 2 × Spielwert)
```

Beispiel: Karo mit 1, Spiel einfach ergibt 18. Der Reizwert ist 60. Dann ist `k = ⌈60 / 9⌉ = 7` und der Spielwert 63. Gewonnen zählt das Spiel mit +63. Verloren wird es mit −126 abgeschrieben.

Die App wertet ein Spiel als überreizt, sobald der Spielwert unter dem eingetragenen Reizwert liegt. Die Vorschau zeigt das an. Die Option „Überreizen“ gilt vor Spielbeginn:

- **ISkO (Standard):** Handspiele sind überreizt immer verloren. Skat-Spiele zählen mit dem vervielfachten Grundwert, also gewonnen oder verloren wie ein normales Spiel.
- **Immer verloren (Hausregel):** Jedes überreizte Spiel zählt als verloren, auch Skat-Spiele. Das war die frühere Regel der App.

## Wertung

### Spielpunkte (Standard)

Der Alleinspieler erhält beim Gewinn den Spielwert und verliert beim Verlust den doppelten Spielwert. Die Gegenspieler erhalten nichts. Diese Zählung ist eine Hauskonvention für den Tisch. Die ISkO nennt die Spielpunkte als Grundlage der Turnierwertung (6.3.1).

### Turnierwertung (ISkO 6.3.1)

```
Wertung = Spielpunkte
        + 50 × (eigene gewonnene − eigene verlorene Spiele)
        + 40 × (verlorene Spiele, bei denen der Spieler zur Gegenpartei gehörte)   Dreiertisch
        + 30 × (verlorene Spiele, bei denen der Spieler zur Gegenpartei gehörte)   Vierertisch
```

Die ISkO sagt in 6.3.1: „Jeder der Gegenpartei erhält bei einem verlorenen Spiel des Alleinspielers eine Gutschrift von je 30 Punkten am Vierertisch und je 40 Punkten am Dreiertisch.“ Am Vierertisch erhält der aussetzende Spieler also nichts. Die App fragt deshalb bei jedem Spiel am Vierertisch im Turniermodus, wer ausgesetzt hat. Die Angabe ist Pflicht. Ältere Einträge ohne Angabe bekommen keine Gutschrift.

**Hausregel (Option vor Spielbeginn):** Am Vierertisch im Turniermodus kann der Tisch festlegen, dass der Ausgesetzte wie die Gegenspieler 30 Punkte erhält. Dann entfällt die Angabe des Ausgesetzten. Die Voreinstellung ist „Keine Punkte (ISkO)“. Die Option wird mit dem Spiel gespeichert.

Beispiel aus der ISkO (Vierertisch): Spieler A hat 437 Spielpunkte, 12 Spiele gewonnen und 3 verloren. B, C und D haben zusammen 6 Spiele verloren, und A war bei allen sechs Gegenpartei. Also `437 + 9 × 50 + 6 × 30 = 1067`. Dieses Beispiel ist im Test `test/game.test.js` hinterlegt. Im Test ist A nie ausgesetzt.

### Rangliste

Die Rangliste sortiert nach der gewählten Wertung. Bei gleichem Wert entscheiden mehr gewonnene und dann weniger verlorene Spiele (ISkO 6.3.1). Bei völliger Gleichheit teilen sich die Spieler den Platz. Die ISkO sieht hier ein Los vor. Die App verlost nichts.

## Verlauf und Korrektur

Jedes Spiel hat einen Eintrag mit Rechenweg, Veränderung und Zwischenstand. Der neueste steht oben. Ein Eintrag lässt sich korrigieren oder löschen. Die letzte Aktion lässt sich zurücknehmen. Die ISkO verlangt für Korrekturen in der Spielliste die Bestätigung aller Mitspieler (6.2.7). Die App kennt dafür keine Bestätigung. Der Nutzer entscheidet.

## Offene Punkte

Die folgenden Punkte sind nicht sicher geklärt oder liegen außerhalb des Umfangs. Sie sind bewusst nicht stillschweigend geraten. Erledigte Punkte stehen unten und sind mit der Fundstelle belegt.

1. **Fassung der ISkO.** Die App folgt der Fassung November 2018. Ob es spätere Änderungen gibt, ist nicht geprüft.
2. **Überreizen bei Spielen mit Skataufnahme.** ISkO 3.6.3 erklärt ein überreiztes Handspiel für verloren, auch wenn der Alleinspieler mehr als 60 Augen hat. ISkO 3.6.1 sagt für Spiele mit Skataufnahme nur, dass der Grundwert vervielfacht wird, bis er den Reizwert erreicht. Der Text entscheidet nicht, ob ein solches Spiel dann verloren ist. Die App bietet beide Lesarten als Option vor Spielbeginn. Standard ist die ISkO-Lesart. Welche Lesart am Tisch gilt, entscheidet der Tisch.
3. **Null-Überreizung.** ISkO 3.6.2 regelt das Ansagen eines nicht mehr durchführbaren Nullspiels. Der Verlust wird dann als Farb- oder Grandspiel berechnet, unter Berücksichtigung der letzten Reizhöhe und der Spitzen. Die App erfasst bei Null keinen Reizwert. Der Verlust lässt sich als verlorenes Farb- oder Grandspiel von Hand eintragen. Der Spielwert wird dann nicht aus der Reizhöhe berechnet.
4. **Ansagefehler.** Ein Spiel mit falscher Kartenzahl oder eine Ansage nach der Skataufnahme (ISkO 3.5.3, 3.5.4) wird nicht eigens erfasst. Es wird als normales Spiel eingetragen.
5. **Hauskonvention Ziel und Wertung.** Die Ziele „10 Runden“ und „20 Runden“, die Standardwertung „Spielpunkte“ und die Hausregel zum Ausgesetzten sind Hausregeln, keine Vorgaben der ISkO.
6. **Nicht enthalten:** Kontra und Re, Bock, Ramsch, Durchmarsch und Eingaben, die eine Gewinnstufe automatisch aus den Augen berechnen.

### Erledigt

- **Gewinnstufe Schwarz bei Handspielen.** Die Tabelle 2.5.1 (Klasse II, Handspiele) führt Stufe 4 als „Schneider angesagt oder Schwarz“. Die App folgt der Tabelle.
- **Vierertisch.** Der aussetzende Kartengeber wird bei jedem Spiel im Turniermodus erfasst. Er erhält keine Gutschrift, weil ISkO 6.3.1 nur der Gegenpartei eine Gutschrift gibt (PR #3).
