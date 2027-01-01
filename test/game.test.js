import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  eintragPruefen, spielBerechnen, neuesSpiel, eintragen, aendern, loeschen, zuruecknehmen,
  stand, verlauf, zielErreicht, speichern, laden, vorschau, spielName,
} from '../js/game.js';

// Hilfsfunktion: Eingabe mit Standardwerten. Überschreibungen über das Objekt.
const e = (over = {}) => ({
  alleinspieler: 0,
  spiel: 'Karo',
  mit: true,
  spitzen: 1,
  hand: false,
  offen: false,
  stufe: 1,
  gewonnen: true,
  reizwert: null,
  ...over,
});

const spiel3 = (over = {}) => neuesSpiel({ namen: ['Anna', 'Ben', 'Chris'], spielerzahl: 3, ...over });

// ---------- Spielwerte nach ISkO ----------

test('Grundwerte der Farben und Grand (ISkO 2.4.1)', () => {
  assert.equal(spielBerechnen(e({ spiel: 'Karo', spitzen: 1, stufe: 1 })).spielwert, 9 * 2);
  assert.equal(spielBerechnen(e({ spiel: 'Herz', spitzen: 1, stufe: 1 })).spielwert, 10 * 2);
  assert.equal(spielBerechnen(e({ spiel: 'Pik', spitzen: 1, stufe: 1 })).spielwert, 11 * 2);
  assert.equal(spielBerechnen(e({ spiel: 'Kreuz', spitzen: 1, stufe: 1 })).spielwert, 12 * 2);
  assert.equal(spielBerechnen(e({ spiel: 'Grand', spitzen: 1, stufe: 1 })).spielwert, 24 * 2);
});

test('Kreuz mit 3, Schneider: 12 × (3 + 2) = 60 (Summe der Fälle, ISkO 2.5.3)', () => {
  const b = spielBerechnen(e({ spiel: 'Kreuz', spitzen: 3, stufe: 2 }));
  assert.equal(b.spielwert, 60);
  assert.equal(b.faelle, 5);
  assert.equal(b.punkte, 60);
});

test('Kreuz ouvert mit zweien zählt 9 × 12 = 108 (ISkO 2.5.8)', () => {
  const b = spielBerechnen(e({ spiel: 'Kreuz', mit: true, spitzen: 2, offen: true, hand: true, gewonnen: true }));
  assert.equal(b.spielwert, 108);
});

test('Grand ouvert mit vieren zählt 11 × 24 = 264 (ISkO 2.5.8)', () => {
  const b = spielBerechnen(e({ spiel: 'Grand', mit: true, spitzen: 4, offen: true, gewonnen: true }));
  assert.equal(b.spielwert, 264);
});

test('Ouvert ignoriert die Gewinnstufe und zählt Offen (7) und macht das Spiel zum Handspiel', () => {
  const v = eintragPruefen(e({ spiel: 'Karo', offen: true, hand: false, stufe: 1 }), 3);
  assert.equal(v.hand, true);
  assert.equal(v.stufe, null);
  assert.equal(spielBerechnen(v).stufe, 7);
});

test('Handspiel: Schwarz angesagt (6) mit Karo Hand ohne 2 → 9 × (2 + 6) = 72', () => {
  const b = spielBerechnen(e({ spiel: 'Karo', mit: false, spitzen: 2, hand: true, stufe: 6 }));
  assert.equal(b.spielwert, 72);
});

test('Verlorenes Spiel: der Spielwert wird doppelt abgeschrieben (ISkO 2.5.11)', () => {
  const b = spielBerechnen(e({ spiel: 'Pik', spitzen: 2, stufe: 1, gewonnen: false }));
  assert.equal(b.spielwert, 33);
  assert.equal(b.punkte, -66);
});

test('Null-Spiele haben feste Werte: 23, Hand 35, ouvert 46, ouvert Hand 59 (ISkO 2.4.2)', () => {
  const null_ = (over) => ({ alleinspieler: 0, spiel: 'Null', gewonnen: true, ...over });
  assert.equal(spielBerechnen(eintragPruefen(null_({}), 3)).spielwert, 23);
  assert.equal(spielBerechnen(eintragPruefen(null_({ hand: true }), 3)).spielwert, 35);
  assert.equal(spielBerechnen(eintragPruefen(null_({ offen: true }), 3)).spielwert, 46);
  assert.equal(spielBerechnen(eintragPruefen(null_({ hand: true, offen: true }), 3)).spielwert, 59);
});

test('Verlorenes Null ouvert Hand: −118', () => {
  const v = eintragPruefen({ alleinspieler: 1, spiel: 'Null', hand: true, offen: true, gewonnen: false }, 3);
  assert.equal(spielBerechnen(v).punkte, -118);
});

test('Spielnamen wie in der Spielliste', () => {
  assert.equal(spielName(eintragPruefen(e({ spiel: 'Kreuz', mit: false, spitzen: 2, hand: true, stufe: 2 }), 3)), 'Kreuz Hand ohne 2');
  assert.equal(spielName(eintragPruefen(e({ spiel: 'Grand', offen: true, spitzen: 4 }), 3)), 'Grand ouvert mit 4');
  assert.equal(spielName(eintragPruefen({ alleinspieler: 0, spiel: 'Null', hand: true, offen: true, gewonnen: true }, 3)), 'Null ouvert Hand');
});

// ---------- Eingabeprüfung ----------

test('Gewinnstufen je Spielklasse (ISkO 2.5.1)', () => {
  assert.throws(() => eintragPruefen(e({ stufe: 4 }), 3), /Gewinnstufe/);
  assert.throws(() => eintragPruefen(e({ hand: true, stufe: 1 }), 3), /Gewinnstufe/);
  assert.doesNotThrow(() => eintragPruefen(e({ hand: true, stufe: 6 }), 3));
  assert.throws(() => eintragPruefen(e({ hand: true, stufe: 7 }), 3), /Gewinnstufe/);
});

test('Spitzen: Farbe 1 bis 11, Grand 1 bis 4 (ISkO 2.3.3)', () => {
  assert.doesNotThrow(() => eintragPruefen(e({ spitzen: 11 }), 3));
  assert.throws(() => eintragPruefen(e({ spitzen: 12 }), 3), /Spitzen/);
  assert.throws(() => eintragPruefen(e({ spitzen: 0 }), 3), /Spitzen/);
  assert.doesNotThrow(() => eintragPruefen(e({ spiel: 'Grand', spitzen: 4 }), 3));
  assert.throws(() => eintragPruefen(e({ spiel: 'Grand', spitzen: 5 }), 3), /Spitzen/);
});

test('Alleinspieler, Spiel und Ergebnis sind Pflichtangaben', () => {
  assert.throws(() => eintragPruefen(e({ alleinspieler: 3 }), 3), /Alleinspieler/);
  assert.throws(() => eintragPruefen(e({ alleinspieler: null }), 3), /Alleinspieler/);
  assert.throws(() => eintragPruefen(e({ spiel: 'Bock' }), 3), /Spiel/);
  assert.throws(() => eintragPruefen(e({ gewonnen: null }), 3), /gewonnen oder verloren/);
});

test('Reizwert liegt zwischen 18 und 264 (ISkO 3.3.1)', () => {
  assert.throws(() => eintragPruefen(e({ reizwert: 17 }), 3), /Reizwert/);
  assert.throws(() => eintragPruefen(e({ reizwert: 265 }), 3), /Reizwert/);
  assert.equal(eintragPruefen(e({ reizwert: 18 }), 3).reizwert, 18);
});

// ---------- Überreizen (ISkO 3.6) ----------

test('Überreizen, Regel „verloren“: Grundwert wird vervielfacht, das Spiel gilt als verloren', () => {
  // Karo mit 1, Spiel einfach = 9 × 2 = 18 unter Reizwert 60. k = ceil(60/9) = 7, Wert 63, doppelt abgeschrieben.
  const b = spielBerechnen(e({ spiel: 'Karo', spitzen: 1, stufe: 1, gewonnen: true, reizwert: 60 }), 'verloren');
  assert.equal(b.ueberreizt, true);
  assert.equal(b.gewonnen, false);
  assert.equal(b.spielwert, 63);
  assert.equal(b.punkte, -126);
});

test('Reizwert genau erreicht: nicht überreizt', () => {
  const b = spielBerechnen(e({ spiel: 'Karo', spitzen: 1, stufe: 1, gewonnen: true, reizwert: 18 }));
  assert.equal(b.ueberreizt, false);
  assert.equal(b.punkte, 18);
});

// ---------- Vorschau ----------

test('Vorschau meldet fehlende Angaben und berechnet vollständige Eingaben', () => {
  assert.equal(vorschau({ alleinspieler: null }, 3).ok, false);
  const v = vorschau(e({ spiel: 'Herz', spitzen: 2, stufe: 3 }), 3);
  assert.equal(v.ok, true);
  assert.equal(v.berechnung.spielwert, 50);
});

// ---------- Stand und Turnierwertung ----------

test('Turnierwertung Vierertisch nach ISkO 6.3.1: 437 + 9 × 50 + 6 × 30 = 1067', () => {
  // Spieler A: 12 gewonnene und 3 verlorene Null-Spiele mit Spielpunkten 437.
  // Die anderen drei verlieren zusammen 6 Spiele.
  // Aussetzer: A ist nie ausgesetzt, damit A bei jeder verlorenen Partie der anderen zur Gegenpartei gehört.
  const null_ = (alleinspieler, gewonnen, over = {}) => ({ alleinspieler, aussetzer: 3, spiel: 'Null', gewonnen, ...over });
  const spiele = [
    ...Array.from({ length: 7 }, () => null_(0, true, { hand: true, offen: true })), // 7 × 59
    null_(0, true, { offen: true }), // 46
    ...Array.from({ length: 2 }, () => null_(0, true, { hand: true })), // 2 × 35
    ...Array.from({ length: 2 }, () => null_(0, true)), // 2 × 23
    ...Array.from({ length: 3 }, () => null_(0, false)), // 3 × −46
    null_(1, false), null_(1, false), null_(2, false), null_(2, false),
    null_(3, false, { aussetzer: 1 }), null_(3, false, { aussetzer: 1 }),
  ];
  const state = { ...neuesSpiel({ namen: ['A', 'B', 'C', 'D'], spielerzahl: 4, wertung: 'turnier' }), spiele: spiele.map((x) => eintragPruefen(x, 4)) };
  const s = stand(state);
  assert.equal(s[0].spielpunkte, 437);
  assert.equal(s[0].turnier, 1067);
  assert.equal(s[0].gewonnen, 12);
  assert.equal(s[0].verloren, 3);
});

test('Turnierwertung Dreiertisch: Gutschrift 40 je verlorenem Spiel der anderen', () => {
  const state = {
    ...spiel3({ wertung: 'turnier' }),
    spiele: [eintragPruefen(e({ alleinspieler: 0, spiel: 'Karo', spitzen: 1, stufe: 1, gewonnen: false }), 3)],
  };
  const s = stand(state);
  assert.equal(s[0].spielpunkte, -36);
  assert.equal(s[0].turnier, -36 - 50);
  assert.equal(s[1].turnier, 40);
  assert.equal(s[2].turnier, 40);
});

test('Spielpunkte-Modus: Gegenspieler erhalten nichts', () => {
  const state = { ...spiel3(), spiele: [eintragPruefen(e({ alleinspieler: 1, spiel: 'Herz', spitzen: 2, stufe: 1 }), 3)] };
  const s = stand(state);
  assert.deepEqual(s.map((p) => p.wert), [0, 30, 0]);
});

const vier = (over = {}) => neuesSpiel({ namen: ['A', 'B', 'C', 'D'], spielerzahl: 4, wertung: 'turnier', ...over });

test('Vierertisch: der Aussetzer erhält bei verlorenem Spiel des Alleinspielers keine Gutschrift', () => {
  const state = { ...vier(), spiele: [eintragPruefen(e({ alleinspieler: 0, spiel: 'Karo', spitzen: 1, stufe: 1, gewonnen: false, aussetzer: 3 }), 4)] };
  const s = stand(state);
  assert.equal(s[0].turnier, -36 - 50);
  assert.equal(s[1].turnier, 30);
  assert.equal(s[2].turnier, 30);
  assert.equal(s[3].turnier, 0);
});

test('Vierertisch: auch bei gewonnenem Spiel des Alleinspielers gibt es keine Gutschrift', () => {
  const state = { ...vier(), spiele: [eintragPruefen(e({ alleinspieler: 0, spiel: 'Karo', spitzen: 1, stufe: 1, gewonnen: true, aussetzer: 2 }), 4)] };
  const s = stand(state);
  assert.deepEqual(s.map((p) => p.turnier), [18 + 50, 0, 0, 0]);
});

test('Vierertisch: ohne Angabe des Aussetzers gibt es keine Gutschrift (ältere Einträge)', () => {
  const state = { ...vier(), spiele: [eintragPruefen(e({ alleinspieler: 0, spiel: 'Karo', gewonnen: false }), 4)] };
  assert.equal(state.spiele[0].aussetzer, null);
  assert.deepEqual(stand(state).map((p) => p.turnier), [-36 - 50, 0, 0, 0]);
});

test('Vierertisch Turnier: ohne Aussetzer wird kein Spiel eingetragen oder geändert', () => {
  const s = vier();
  assert.throws(() => eintragen(s, e({ alleinspieler: 0 })), /ausgesetzten Spieler/);
  assert.throws(() => eintragen(s, e({ alleinspieler: 0, aussetzer: 0 })), /ausgesetzten Spieler/);
  const mit = eintragen(s, e({ alleinspieler: 0, aussetzer: 2 }));
  assert.throws(() => aendern(mit, 0, e({ alleinspieler: 0 })), /ausgesetzten Spieler/);
  assert.equal(vorschau(e({ alleinspieler: 0 }), s).ok, false);
  assert.equal(vorschau(e({ alleinspieler: 0, aussetzer: 1 }), s).ok, true);
});

test('Option „Aussetzer erhält Punkte“: alle Gegenspieler erhalten 30, keine Angabe nötig', () => {
  const s = vier({ aussetzerPunkte: true });
  assert.doesNotThrow(() => eintragen(s, e({ alleinspieler: 0, spiel: 'Karo', gewonnen: false })));
  const state = { ...s, spiele: [eintragPruefen(e({ alleinspieler: 0, spiel: 'Karo', gewonnen: false }), 4)] };
  const werte = stand(state).map((p) => p.turnier);
  assert.deepEqual(werte, [-36 - 50, 30, 30, 30]);
});

test('Option „Aussetzer erhält Punkte“ wird gespeichert und geladen, ältere Stände haben sie aus', () => {
  const s = vier({ aussetzerPunkte: true });
  assert.equal(laden(speichern(s)).aussetzerPunkte, true);
  assert.equal(neuesSpiel({ namen: ['A', 'B', 'C', 'D'], spielerzahl: 4 }).aussetzerPunkte, false);
  const alt = JSON.stringify({ version: 1, namen: ['A', 'B', 'C', 'D'], spielerzahl: 4, ziel: null, wertung: 'turnier', spiele: [] });
  assert.equal(laden(alt).aussetzerPunkte, false);
});

test('Spielpunkte und Dreiertisch verlangen keinen Aussetzer', () => {
  assert.doesNotThrow(() => eintragen(vier({ wertung: 'spielpunkte' }), e({ alleinspieler: 0 })));
  assert.doesNotThrow(() => eintragen(spiel3({ wertung: 'turnier' }), e({ alleinspieler: 0 })));
});

test('Rangliste: gleicher Stand teilt den Platz, sonst zählt der Stand', () => {
  const state = {
    ...spiel3(),
    spiele: [
      eintragPruefen(e({ alleinspieler: 1, spiel: 'Karo', spitzen: 1, stufe: 1 }), 3),
      eintragPruefen(e({ alleinspieler: 2, spiel: 'Karo', spitzen: 1, stufe: 1 }), 3),
    ],
  };
  const s = stand(state);
  assert.equal(s[0].platz, 3);
  assert.equal(s[1].platz, 1);
  assert.equal(s[2].platz, 1);
});

test('Verlauf: neueste zuerst, mit Veränderung und Zwischenstand', () => {
  const state = {
    ...spiel3(),
    spiele: [
      eintragPruefen(e({ alleinspieler: 0, spiel: 'Karo', spitzen: 1, stufe: 1 }), 3),
      eintragPruefen(e({ alleinspieler: 1, spiel: 'Karo', spitzen: 1, stufe: 1, gewonnen: false }), 3),
    ],
  };
  const v = verlauf(state);
  assert.equal(v[0].nummer, 2);
  assert.deepEqual(v[0].veraenderung, [{ name: 'Ben', delta: -36 }]);
  assert.deepEqual(v[1].veraenderung, [{ name: 'Anna', delta: 18 }]);
  assert.deepEqual(v[1].zwischenstand.map((z) => z.wert), [18, 0, 0]);
});

// ---------- Spielzustand ----------

test('Neues Spiel: Namen, Vorgaben und Standardnamen', () => {
  const s = neuesSpiel({ namen: ['  Anna ', ''], spielerzahl: 3 });
  assert.deepEqual(s.namen, ['Anna', 'Spieler 2', 'Spieler 3']);
  assert.equal(s.ziel, null);
  assert.equal(s.wertung, 'spielpunkte');
});

test('Neues Spiel: Fehler bei Spielerzahl, Name, Dopplung und Ziel', () => {
  assert.throws(() => neuesSpiel({ spielerzahl: 5 }), /3 oder 4/);
  assert.throws(() => neuesSpiel({ namen: ['x'.repeat(21)] }), /20 Zeichen/);
  assert.throws(() => neuesSpiel({ namen: ['Anna', 'Anna', 'C'] }), /nur einmal/);
  assert.throws(() => neuesSpiel({ ziel: 5 }), /Ziel/);
});

test('Ziel nach Runden: Runde hat so viele Spiele wie Spieler', () => {
  // Ziel 1 Runde ist keine Auswahl. Der Test setzt es direkt, um die Zählung zu prüfen.
  const s = { ...spiel3(), ziel: 1 };
  let state = s;
  for (let i = 0; i < 3; i += 1) {
    assert.equal(zielErreicht(state), false);
    state = eintragen(state, e({ alleinspieler: i }));
  }
  assert.equal(zielErreicht(state), true);
  assert.throws(() => eintragen(state, e()), /Ziel ist erreicht/);
});

test('Eintragen, Ändern, Löschen und Zurücknehmen geben neue Zustände zurück', () => {
  const s0 = spiel3();
  const s1 = eintragen(s0, e({ alleinspieler: 0 }));
  const s2 = eintragen(s1, e({ alleinspieler: 1 }));
  assert.equal(s0.spiele.length, 0);
  assert.equal(s2.spiele.length, 2);
  const s3 = aendern(s2, 0, e({ alleinspieler: 2, spiel: 'Grand', spitzen: 2, stufe: 1 }));
  assert.equal(s3.spiele[0].spiel, 'Grand');
  assert.equal(loeschen(s3, 1).spiele.length, 1);
  assert.equal(zuruecknehmen(s3).spiele.length, 1);
  assert.throws(() => zuruecknehmen(s0), /nichts zurückzunehmen/);
  assert.throws(() => loeschen(s2, 5), /gibt es nicht/);
});

test('Speichern und Laden stellen den Zustand wieder her', () => {
  const s = eintragen(spiel3({ ziel: 10, wertung: 'turnier' }), e({ alleinspieler: 2, spiel: 'Pik', spitzen: 3, stufe: 2 }));
  const wieder = laden(speichern(s));
  assert.deepEqual(wieder, s);
});

test('Beschädigte oder fremde Daten werden verworfen', () => {
  assert.equal(laden('kein json'), null);
  assert.equal(laden('null'), null);
  assert.equal(laden(JSON.stringify({ version: 2, spiele: [] })), null);
  assert.equal(laden(JSON.stringify({ version: 1, spielerzahl: 3, namen: ['a', 'b', 'c'], ziel: null, wertung: 'spielpunkte', spiele: [{ alleinspieler: 9 }] })), null);
});

// ---------- Überreizen als Option (Standard: ISkO) ----------

test('Überreizen, Regel „isko“: gewonnenes Skat-Spiel zählt mit dem vervielfachten Grundwert', () => {
  const b = spielBerechnen(e({ spiel: 'Karo', spitzen: 1, stufe: 1, gewonnen: true, reizwert: 60 }), 'isko');
  assert.equal(b.ueberreizt, true);
  assert.equal(b.gewonnen, true);
  assert.equal(b.spielwert, 9 * 7);
  assert.equal(b.punkte, 63);
});

test('Überreizen, Regel „isko“: verlorenes Skat-Spiel wird doppelt abgeschrieben', () => {
  const b = spielBerechnen(e({ spiel: 'Karo', spitzen: 1, stufe: 1, gewonnen: false, reizwert: 60 }), 'isko');
  assert.equal(b.gewonnen, false);
  assert.equal(b.punkte, -126);
});

test('Überreizen, Regel „isko“: Handspiele sind überreizt immer verloren (ISkO 3.6.3)', () => {
  const b = spielBerechnen(e({ spiel: 'Karo', spitzen: 1, stufe: 2, hand: true, gewonnen: true, reizwert: 60 }), 'isko');
  assert.equal(b.ueberreizt, true);
  assert.equal(b.gewonnen, false);
  assert.equal(b.punkte, -126);
});

test('Überreizen: Standard ist „isko“, ungültige Regel wird abgelehnt', () => {
  assert.equal(neuesSpiel({ namen: ['A', 'B', 'C'] }).ueberreizen, 'isko');
  assert.throws(() => neuesSpiel({ namen: ['A', 'B', 'C'], ueberreizen: 'frei' }), /Überreizen-Regel/);
});

test('Überreizen: die Regel wirkt auf den Stand, ältere Stände behalten „verloren“', () => {
  const eintrag = eintragPruefen(e({ alleinspieler: 0, spiel: 'Karo', spitzen: 1, stufe: 1, gewonnen: true, reizwert: 60 }), 3);
  const isko = { ...spiel3(), spiele: [eintrag] };
  const verloren = { ...spiel3({ ueberreizen: 'verloren' }), spiele: [eintrag] };
  assert.equal(stand(isko)[0].spielpunkte, 63);
  assert.equal(stand(verloren)[0].spielpunkte, -126);
  const alt = JSON.stringify({ version: 1, namen: ['A', 'B', 'C'], spielerzahl: 3, ziel: null, wertung: 'spielpunkte', spiele: [eintrag] });
  assert.equal(laden(alt).ueberreizen, 'verloren');
  assert.equal(laden(speichern(isko)).ueberreizen, 'isko');
});
