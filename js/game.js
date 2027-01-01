// Skat-Zähler: reine Spiellogik ohne DOM.
// Grundlage: Internationale Skatordnung (ISkO, Fassung November 2018, dskv.de).
// Grundwerte 2.4, Spitzen 2.3, Gewinnstufen 2.5, Überreizen 3.6, Turnierwertung 6.3.
// Jede Aktion gibt ein neues Zustandsobjekt zurück. Ungültige Eingaben werfen einen RangeError.

export const FARBEN = ['Karo', 'Herz', 'Pik', 'Kreuz'];
export const SPIELE = [...FARBEN, 'Grand', 'Null'];
export const GRUNDWERT = { Karo: 9, Herz: 10, Pik: 11, Kreuz: 12, Grand: 24 };
export const NULL_WERT = { normal: 23, hand: 35, ouvert: 46, ouvertHand: 59 };
export const SPITZEN_MAX = { Farbe: 11, Grand: 4 };
export const REIZWERT = { min: 18, max: 264 };
export const OFFEN_STUFE = 7;
export const NAME_MAX = 20;
export const SPIELERZAHLEN = [3, 4];
// Ziel in Runden. null bedeutet ohne Ziel. Eine Runde hat so viele Spiele, wie Spieler am Tisch sind.
export const ZIELE = [null, 10, 20];
export const WERTUNGEN = ['spielpunkte', 'turnier'];
// Überreizen mit Skataufnahme (ISkO 3.6.1). „isko“: der Grundwert wird vervielfacht, das Spiel kann gewonnen sein.
// „verloren“: jedes überreizte Spiel zählt als verloren (bisherige Hausregel). Handspiele sind immer verloren (3.6.3).
export const UEBERREIZEN = ['isko', 'verloren'];
export const UEBERREIZEN_STANDARD = 'isko';

// Gewinnstufen nach ISkO 2.5.1. Die Zahl ist die Anzahl der Fälle (ISkO 2.5.3).
export const STUFEN_MIT_SKAT = [
  { stufe: 1, label: 'Spiel einfach' },
  { stufe: 2, label: 'Schneider' },
  { stufe: 3, label: 'Schwarz' },
];
export const STUFEN_HAND = [
  { stufe: 2, label: 'Spiel einfach' },
  { stufe: 3, label: 'Schneider' },
  { stufe: 4, label: 'Schneider angesagt oder Schwarz' },
  { stufe: 5, label: 'Schneider angesagt und Schwarz' },
  { stufe: 6, label: 'Schwarz angesagt' },
];

export const istNullSpiel = (e) => e.spiel === 'Null';

// Am Vierertisch mit Turnierwertung muss bei jedem Spiel gesagt werden, wer ausgesetzt hat (ISkO 6.3.1).
// Nur dann ist klar, wer zur Gegenpartei gehört. Mit der Option „Aussetzer erhält Punkte“ entfällt das,
// weil dann alle Nicht-Alleinspieler eine Gutschrift bekommen.
export function aussetzerPflicht(state) {
  return state.spielerzahl === 4 && state.wertung === 'turnier' && !state.aussetzerPunkte;
}

// Prüft eine Spieleingabe und gibt den bereinigten Eintrag zurück.
export function eintragPruefen(eingabe, spielerzahl) {
  const e = eingabe ?? {};
  if (!Number.isInteger(e.alleinspieler) || e.alleinspieler < 0 || e.alleinspieler >= spielerzahl) {
    throw new RangeError('Bitte einen Alleinspieler wählen.');
  }
  if (!SPIELE.includes(e.spiel)) throw new RangeError('Bitte ein Spiel wählen.');
  if (typeof e.gewonnen !== 'boolean') {
    throw new RangeError('Bitte wählen, ob das Spiel gewonnen oder verloren wurde.');
  }
  const offen = e.offen === true;
  // Ungültiger oder fehlender Aussetzer ergibt null. Ob das erlaubt ist, prüft eintragen/aendern.
  const aussetzer = Number.isInteger(e.aussetzer) && e.aussetzer >= 0 && e.aussetzer < spielerzahl
    && e.aussetzer !== e.alleinspieler ? e.aussetzer : null;

  if (e.spiel === 'Null') {
    // Null ouvert gibt es auch mit Skataufnahme (46), daher erzwingt „offen“ hier kein Handspiel.
    return {
      alleinspieler: e.alleinspieler,
      aussetzer,
      spiel: 'Null',
      mit: null,
      spitzen: null,
      hand: e.hand === true,
      offen,
      stufe: null,
      gewonnen: e.gewonnen,
      reizwert: null, // Null-Überreizung ist nicht abgebildet, siehe docs/regeln.md
    };
  }

  if (typeof e.mit !== 'boolean') throw new RangeError('Bitte Mit oder Ohne wählen.');
  const max = e.spiel === 'Grand' ? SPITZEN_MAX.Grand : SPITZEN_MAX.Farbe;
  if (!Number.isInteger(e.spitzen) || e.spitzen < 1 || e.spitzen > max) {
    throw new RangeError(`Die Spitzen müssen zwischen 1 und ${max} liegen.`);
  }

  // Ouvert-Farb- und Grandspiele sind immer Handspiele (ISkO 2.5.8).
  const hand = e.hand === true || offen;
  let stufe = null;
  if (!offen) {
    const erlaubt = (hand ? STUFEN_HAND : STUFEN_MIT_SKAT).map((s) => s.stufe);
    if (!erlaubt.includes(e.stufe)) throw new RangeError('Bitte eine Gewinnstufe wählen.');
    stufe = e.stufe;
  }

  let reizwert = null;
  if (e.reizwert !== null && e.reizwert !== undefined && e.reizwert !== '') {
    if (!Number.isInteger(e.reizwert) || e.reizwert < REIZWERT.min || e.reizwert > REIZWERT.max) {
      throw new RangeError(`Der Reizwert muss zwischen ${REIZWERT.min} und ${REIZWERT.max} liegen.`);
    }
    reizwert = e.reizwert;
  }

  return {
    alleinspieler: e.alleinspieler,
    aussetzer,
    spiel: e.spiel,
    mit: e.mit,
    spitzen: e.spitzen,
    hand,
    offen,
    stufe,
    gewonnen: e.gewonnen,
    reizwert,
  };
}

// Bezeichnung des Spiels, z. B. „Kreuz mit 3“, „Grand Hand ohne 2“, „Null ouvert Hand“.
export function spielName(e) {
  if (istNullSpiel(e)) {
    return ['Null', e.offen && 'ouvert', e.hand && 'Hand'].filter(Boolean).join(' ');
  }
  const art = e.offen ? ' ouvert' : e.hand ? ' Hand' : '';
  return `${e.spiel}${art} ${e.mit ? 'mit' : 'ohne'} ${e.spitzen}`;
}

export function gewinnstufeLabel(e) {
  if (istNullSpiel(e)) return '';
  if (e.offen) return 'Offen';
  const liste = e.hand ? STUFEN_HAND : STUFEN_MIT_SKAT;
  return liste.find((s) => s.stufe === e.stufe)?.label ?? '';
}

// Berechnet Spielwert und Punkte eines Eintrags.
// Gewonnen: Alleinspieler erhält den Spielwert. Verloren: der doppelte Spielwert wird abgeschrieben (ISkO 2.5.11).
export function spielBerechnen(e, ueberreizen = UEBERREIZEN_STANDARD) {
  if (istNullSpiel(e)) {
    const wert = e.offen
      ? e.hand ? NULL_WERT.ouvertHand : NULL_WERT.ouvert
      : e.hand ? NULL_WERT.hand : NULL_WERT.normal;
    return {
      name: spielName(e),
      grundwert: null,
      spitzen: null,
      stufe: null,
      faelle: null,
      spielwert: wert,
      ueberreizt: false,
      gewonnen: e.gewonnen,
      punkte: e.gewonnen ? wert : -2 * wert,
      rechenweg: `Null-Wert ${wert}`,
    };
  }

  const grundwert = GRUNDWERT[e.spiel];
  const stufe = e.offen ? OFFEN_STUFE : e.stufe;
  const faelle = e.spitzen + stufe;
  let spielwert = grundwert * faelle;
  let gewonnen = e.gewonnen;
  let ueberreizt = false;
  let rechenweg = `${grundwert} × (${e.spitzen} + ${stufe}) = ${spielwert}`;

  // Überreizt (ISkO 3.6.1, 3.6.3): Der Spielwert erreicht den Reizwert nicht. Dann wird der Grundwert
  // so oft genommen, bis er mindestens den Reizwert erreicht. Handspiele gelten als verloren. Bei Skat-Spielen
  // hängt es von der Option ab: „isko“ rechnet den vervielfachten Wert wie einen normalen Gewinn oder Verlust,
  // „verloren“ zählt das Spiel als verloren.
  if (e.reizwert !== null && spielwert < e.reizwert) {
    const k = Math.ceil(e.reizwert / grundwert);
    const unter = `${grundwert} × (${e.spitzen} + ${stufe}) = ${grundwert * faelle} unter Reizwert ${e.reizwert}`;
    ueberreizt = true;
    spielwert = grundwert * k;
    if (e.hand || ueberreizen === 'verloren') {
      gewonnen = false;
      rechenweg = `${unter}, überreizt: ${grundwert} × ${k}`;
    } else {
      rechenweg = `${unter}, vervielfacht: ${grundwert} × ${k}`;
    }
  }

  return {
    name: spielName(e),
    grundwert,
    spitzen: e.spitzen,
    stufe,
    faelle,
    spielwert,
    ueberreizt,
    gewonnen,
    punkte: gewonnen ? spielwert : -2 * spielwert,
    rechenweg,
  };
}

// Prüft eine Eingabe samt Pflichtfeldern für die gewählte Wertung.
function eintragGueltig(eingabe, state) {
  const e = eintragPruefen(eingabe, state.spielerzahl);
  if (aussetzerPflicht(state) && e.aussetzer === null) {
    throw new RangeError('Bitte den ausgesetzten Spieler wählen.');
  }
  return e;
}

// Vorschau für die Eingabe. Gibt bei unvollständiger Eingabe eine Fehlermeldung zurück.
export function vorschau(eingabe, state) {
  try {
    const e = eintragGueltig(eingabe, state);
    return { ok: true, eintrag: e, berechnung: spielBerechnen(e, state.ueberreizen) };
  } catch (err) {
    return { ok: false, fehler: err.message };
  }
}

function namePruefen(name, nummer) {
  const t = typeof name === 'string' ? name.trim() : '';
  if (t.length > NAME_MAX) throw new RangeError(`Namen dürfen höchstens ${NAME_MAX} Zeichen lang sein.`);
  return t || `Spieler ${nummer + 1}`;
}

export function neuesSpiel({
  namen = [], spielerzahl = 3, ziel = null, wertung = 'spielpunkte', aussetzerPunkte = false, ueberreizen = UEBERREIZEN_STANDARD,
} = {}) {
  if (!SPIELERZAHLEN.includes(spielerzahl)) throw new RangeError('Es sind nur 3 oder 4 Spieler möglich.');
  if (!ZIELE.includes(ziel)) throw new RangeError('Dieses Ziel gibt es nicht.');
  if (!WERTUNGEN.includes(wertung)) throw new RangeError('Diese Wertung gibt es nicht.');
  if (!UEBERREIZEN.includes(ueberreizen)) throw new RangeError('Diese Überreizen-Regel gibt es nicht.');
  const liste = Array.from({ length: spielerzahl }, (_, i) => namePruefen(namen[i], i));
  if (new Set(liste).size !== liste.length) throw new RangeError('Jeder Name darf nur einmal vorkommen.');
  return {
    version: 1, spielerzahl, namen: liste, ziel, wertung, aussetzerPunkte: aussetzerPunkte === true, ueberreizen, spiele: [],
  };
}

// Rundennummer (ab 1) des Spiels mit dem Index i (ab 0).
export const rundeVon = (state, i) => Math.floor(i / state.spielerzahl) + 1;

export function zielErreicht(state) {
  return state.ziel !== null && state.spiele.length >= state.ziel * state.spielerzahl;
}

// Stand aller Spieler. Turnierwertung nach ISkO 6.3.1: Spielpunkte, dazu 50 je eigenem gewonnenen
// minus verlorenem Spiel, dazu 40 (Dreiertisch) bzw. 30 (Vierertisch) je verlorenem Spiel des Alleinspielers
// für jeden Gegenspieler. Der Aussetzer am Vierertisch gehört nicht zur Gegenpartei und bekommt nichts,
// außer die Option „Aussetzer erhält Punkte“ ist gewählt (Hausregel, siehe docs/regeln.md).
export function stand(state) {
  const n = state.namen.length;
  const spielpunkte = Array(n).fill(0);
  const gewonnen = Array(n).fill(0);
  const verloren = Array(n).fill(0);
  const gutschriften = Array(n).fill(0);
  for (const e of state.spiele) {
    const b = spielBerechnen(e, state.ueberreizen);
    spielpunkte[e.alleinspieler] += b.punkte;
    if (b.gewonnen) {
      gewonnen[e.alleinspieler] += 1;
    } else {
      verloren[e.alleinspieler] += 1;
      // Am Vierertisch ohne bekannten Aussetzer (ältere Einträge) gibt es keine Gutschrift.
      if (n === 4 && !state.aussetzerPunkte && e.aussetzer === null) continue;
      for (let j = 0; j < n; j += 1) {
        if (j === e.alleinspieler) continue;
        if (!state.aussetzerPunkte && j === e.aussetzer) continue;
        gutschriften[j] += 1;
      }
    }
  }
  const gutschrift = n === 4 ? 30 : 40;
  const turnier = spielpunkte.map((p, i) =>
    p + 50 * (gewonnen[i] - verloren[i]) + gutschrift * gutschriften[i]);
  const wert = state.wertung === 'turnier' ? turnier : spielpunkte;

  const besser = (a, b) => {
    if (wert[a] !== wert[b]) return wert[a] > wert[b];
    if (gewonnen[a] !== gewonnen[b]) return gewonnen[a] > gewonnen[b];
    return verloren[a] < verloren[b];
  };

  return state.namen.map((name, i) => {
    let platz = 1;
    for (let j = 0; j < n; j += 1) if (j !== i && besser(j, i)) platz += 1;
    return {
      index: i,
      name,
      spielpunkte: spielpunkte[i],
      turnier: turnier[i],
      gewonnen: gewonnen[i],
      verloren: verloren[i],
      wert: wert[i],
      platz,
    };
  });
}

export function eintragen(state, eingabe) {
  if (zielErreicht(state)) {
    throw new RangeError('Das Ziel ist erreicht. Bitte das Spiel beenden oder ein neues Spiel starten.');
  }
  const e = eintragGueltig(eingabe, state);
  return { ...state, spiele: [...state.spiele, e] };
}

function pruefeIndex(state, index) {
  if (!Number.isInteger(index) || index < 0 || index >= state.spiele.length) {
    throw new RangeError('Dieses Spiel gibt es nicht.');
  }
}

export function aendern(state, index, eingabe) {
  pruefeIndex(state, index);
  const e = eintragGueltig(eingabe, state);
  const spiele = state.spiele.slice();
  spiele[index] = e;
  return { ...state, spiele };
}

export function loeschen(state, index) {
  pruefeIndex(state, index);
  return { ...state, spiele: state.spiele.filter((_, i) => i !== index) };
}

export function zuruecknehmen(state) {
  if (state.spiele.length === 0) throw new RangeError('Es gibt nichts zurückzunehmen.');
  return loeschen(state, state.spiele.length - 1);
}

// Rechenschritte, neueste zuerst. Jeder Eintrag: Titel, Rechenweg, Veränderung, Zwischenstand.
export function verlauf(state) {
  const schritte = [];
  for (let i = 0; i < state.spiele.length; i += 1) {
    const e = state.spiele[i];
    const vorher = stand({ ...state, spiele: state.spiele.slice(0, i) });
    const nachher = stand({ ...state, spiele: state.spiele.slice(0, i + 1) });
    const b = spielBerechnen(e, state.ueberreizen);
    schritte.push({
      index: i,
      nummer: i + 1,
      runde: rundeVon(state, i),
      titel: `${b.name} · ${state.namen[e.alleinspieler]}`,
      rechenweg: b.rechenweg,
      ergebnis: b.ueberreizt ? (b.gewonnen ? 'gewonnen, überreizt' : 'überreizt') : e.gewonnen ? 'gewonnen' : 'verloren',
      veraenderung: nachher
        .map((p, j) => ({ name: p.name, delta: p.wert - vorher[j].wert }))
        .filter((d) => d.delta !== 0),
      zwischenstand: nachher.map((p) => ({ name: p.name, wert: p.wert })),
    });
  }
  return schritte.reverse();
}

export function speichern(state) {
  return JSON.stringify(state);
}

// Liest einen gespeicherten Zustand. Beschädigte Daten ergeben null.
export function laden(text) {
  try {
    const d = JSON.parse(text);
    if (!d || d.version !== 1 || !Array.isArray(d.spiele)) return null;
    const s = neuesSpiel({
      namen: d.namen, spielerzahl: d.spielerzahl, ziel: d.ziel, wertung: d.wertung, aussetzerPunkte: d.aussetzerPunkte,
      // Stände ohne das Feld stammen aus der Zeit vor der Option: dort galt „verloren“.
      ueberreizen: d.ueberreizen ?? 'verloren',
    });
    return { ...s, spiele: d.spiele.map((x) => eintragPruefen(x, s.spielerzahl)) };
  } catch {
    return null;
  }
}
