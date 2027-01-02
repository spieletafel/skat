// Oberfläche: zeichnet den Bildschirm bei jeder Änderung aus dem Zustand neu und speichert.
// Der DOM hält keinen eigenen Spielstand. Nur der Eingabe-Entwurf liegt als Variable vor.
import * as G from './game.js?v=5';

const KEY = 'skat-zaehler:v1';
const MAX_SPITZEN = (spiel) => (spiel === 'Grand' ? G.SPITZEN_MAX.Grand : G.SPITZEN_MAX.Farbe);

// ---------- Zustand der Oberfläche ----------
let state = null; // laufendes Spiel oder null
let screen = 'setup'; // 'setup' | 'game' | 'ende'
let setup = { spielerzahl: 3, ziel: null, wertung: 'spielpunkte', aussetzerPunkte: false, ueberreizen: 'isko', namen: [] };
let draft = newDraft(); // Eingabe der nächsten Aktion
let editIndex = null; // Index des Spiels, das gerade korrigiert wird
let verlaufOffen = false;
let toastTimer = 0;

const $ = (sel) => document.querySelector(sel);

// ---------- Hilfsfunktionen ----------
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
// Zahlen mit deutschem Tausenderpunkt und echtem Minuszeichen.
const num = (n) => Number(n).toLocaleString('de-DE').replace('-', '−');
const vorzeichen = (n) => (n > 0 ? `+${num(n)}` : n < 0 ? `−${num(-n)}` : '0');

function newDraft() {
  return { alleinspieler: null, aussetzer: null, spiel: null, mit: true, spitzen: 1, hand: false, offen: false, stufe: 1, gewonnen: null, reizwert: null };
}

// Stellt sicher, dass die Gewinnstufe zur Spielklasse passt (Handspiel oder mit Skat).
function passeStufe(d) {
  const liste = d.hand || d.offen ? G.STUFEN_HAND : G.STUFEN_MIT_SKAT;
  if (!liste.some((s) => s.stufe === d.stufe)) d.stufe = liste[0].stufe;
}

function zuEntwurf(e) {
  const d = {
    ...e,
    mit: e.mit ?? true,
    spitzen: e.spitzen ?? 1,
    stufe: e.stufe ?? 1,
  };
  passeStufe(d);
  return d;
}

function loadGame() {
  let text = null;
  try {
    text = localStorage.getItem(KEY);
  } catch {
    return null;
  }
  if (text === null) return null;
  const s = G.laden(text);
  if (!s) {
    try { localStorage.removeItem(KEY); } catch { /* Speicher nicht verfügbar */ }
  }
  return s;
}

function store() {
  try {
    if (state) localStorage.setItem(KEY, G.speichern(state));
    else localStorage.removeItem(KEY);
  } catch {
    toast('Der Spielstand konnte nicht gespeichert werden.');
  }
}

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2400);
}

// Bestätigungsdialog. Gibt true zurück, wenn der Nutzer bestätigt.
function fragen(titel, text, ok) {
  return new Promise((resolve) => {
    const dlg = $('#dialog');
    $('#dialog-title').textContent = titel;
    $('#dialog-text').textContent = text;
    $('#dialog-ok').textContent = ok;
    dlg.addEventListener('close', () => resolve(dlg.returnValue === 'ok'), { once: true });
    dlg.showModal();
  });
}

const laufend = () => state !== null && state.spiele.length > 0 && !G.zielErreicht(state);

// ---------- Navigation und Darstellung ----------
function go(to, { fokus = true } = {}) {
  screen = to;
  render();
  window.scrollTo({ top: 0 });
  if (fokus) document.querySelector(`#${to} h1`)?.focus({ preventScroll: true });
}

// Zeichnet den Bildschirm neu. Der fokussierte Bedienknopf bleibt dabei fokussiert.
function update() {
  const taste = document.activeElement?.dataset?.key;
  render();
  if (taste) document.querySelector(`[data-key="${CSS.escape(taste)}"]`)?.focus({ preventScroll: true });
}

function render() {
  $('#setup').hidden = screen !== 'setup';
  $('#game').hidden = screen !== 'game';
  $('#ende').hidden = screen !== 'ende';
  if (screen === 'setup') renderSetup();
  if (screen === 'game') renderGame();
  if (screen === 'ende') renderEnde();
}

// ---------- Startseite ----------
function optionen(name, werte) {
  return werte
    .map(
      ({ wert, label, checked, key }) => `
      <label class="seg">
        <input type="radio" name="${name}" value="${esc(wert)}" data-key="${esc(key)}"${checked ? ' checked' : ''}>
        <span>${esc(label)}</span>
      </label>`,
    )
    .join('');
}

function renderSetup() {
  const fortsetzen = state && !G.zielErreicht(state) ? 'Zurück zum laufenden Spiel' : 'Endstand ansehen';
  $('#resume').hidden = !state;
  if (state) {
    $('#resume-title').textContent = `${state.spiele.length} ${state.spiele.length === 1 ? 'Spiel' : 'Spiele'} eingetragen`;
    $('#resume-players').textContent = state.namen.join(' · ');
    $('#resume-eyebrow').textContent = G.zielErreicht(state) ? 'Spiel beendet' : 'Spiel läuft noch';
    $('#btn-resume').textContent = fortsetzen;
  }

  const n = setup.spielerzahl;
  $('#count-options').innerHTML = optionen('spielerzahl', G.SPIELERZAHLEN.map((z) => ({
    wert: z,
    label: `${z} Spieler`,
    checked: z === n,
    key: `spielerzahl-${z}`,
  })));
  $('#count-hint').textContent = n === 3
    ? 'Dreiertisch: Alle Spieler sind an jedem Spiel beteiligt.'
    : 'Vierertisch: Der Kartengeber setzt aus. Das wird hier nicht erfasst.';
  $('#player-count').textContent = `${n} Spieler`;

  $('#player-list').innerHTML = Array.from({ length: n }, (_, i) => `
    <li class="player-row seat-${i}">
      <label for="name-${i}" class="seat-label"><span class="seat-dot seat-${i}" aria-hidden="true"></span>Sitz ${i + 1}</label>
      <input id="name-${i}" class="name-input" type="text" data-i="${i}" maxlength="${G.NAME_MAX}"
        autocomplete="off" placeholder="Spieler ${i + 1}" value="${esc(setup.namen[i] ?? '')}">
    </li>`).join('');

  const zielOptionen = [null, 10, 20].map((z) => ({
    wert: z ?? '',
    label: z === null ? 'Ohne Ziel' : `${z} Runden`,
    checked: setup.ziel === z,
    key: `ziel-${z ?? 'ohne'}`,
  }));
  $('#ziel-options').innerHTML = optionen('ziel', zielOptionen);
  $('#ziel-hint').textContent = setup.ziel === null
    ? 'Du entscheidest, wann das Spiel endet. Über „Spiel beenden“ wird der Endstand angezeigt.'
    : `Eine Runde ist ein Spiel pro Spieler. Nach ${setup.ziel} Runden ist das Spiel beendet.`;

  $('#wertung-options').innerHTML = optionen('wertung', [
    { wert: 'spielpunkte', label: 'Spielpunkte', checked: setup.wertung === 'spielpunkte', key: 'wertung-spielpunkte' },
    { wert: 'turnier', label: 'Turnierwertung', checked: setup.wertung === 'turnier', key: 'wertung-turnier' },
  ]);
  $('#wertung-hint').textContent = setup.wertung === 'spielpunkte'
    ? 'Der Alleinspieler erhält den Spielwert oder verliert den doppelten Spielwert. Die Gegenspieler erhalten nichts.'
    : `Wie ISkO 6.3: Zusätzlich 50 Wertungspunkte je gewonnenem bzw. verlorenem Spiel. Gegenspieler erhalten je verlorenem Spiel ${n === 4 ? 30 : 40} Punkte.`;

  $('#ueberreizen-options').innerHTML = optionen('ueberreizen', [
    { wert: 'isko', label: 'ISkO (Standard)', checked: setup.ueberreizen === 'isko', key: 'ueberreizen-isko' },
    { wert: 'verloren', label: 'Immer verloren', checked: setup.ueberreizen === 'verloren', key: 'ueberreizen-verloren' },
  ]);
  $('#ueberreizen-hint').textContent = setup.ueberreizen === 'isko'
    ? 'Skat-Spiel mit Reizwert: Der Grundwert wird vervielfacht, bis er den Reizwert erreicht. Gewonnen zählt es dann mit dem vervielfachten Wert. Handspiele sind überreizt immer verloren (ISkO 3.6.1, 3.6.3).'
    : 'Hausregel: Jedes überreizte Spiel zählt als verloren, auch Skat-Spiele.';

  const aussetzerZeigen = n === 4 && setup.wertung === 'turnier';
  $('#aussetzer-field').hidden = !aussetzerZeigen;
  if (aussetzerZeigen) {
    $('#aussetzer-options').innerHTML = optionen('aussetzer', [
      { wert: 'nein', label: 'Keine Punkte (ISkO)', checked: !setup.aussetzerPunkte, key: 'aussetzer-nein' },
      { wert: 'ja', label: 'Punkte (Hausregel)', checked: setup.aussetzerPunkte, key: 'aussetzer-ja' },
    ]);
    $('#aussetzer-hint').textContent = setup.aussetzerPunkte
      ? 'Der Ausgesetzte erhält wie die Gegenspieler 30 Punkte je verlorenem Spiel des Alleinspielers. Angabe des Ausgesetzten entfällt.'
      : 'Nach ISkO 6.3.1 erhält nur die Gegenpartei die Gutschrift. Bei jedem Spiel wird der Ausgesetzte angegeben und erhält nichts.';
  }
}

// ---------- Spielansicht ----------
function renderGame() {
  if (!state) return go('setup', { fokus: false });
  const n = state.spielerzahl;
  const runde = Math.floor(state.spiele.length / n) + 1;
  const ziel = state.ziel === null ? 'ohne Ziel' : `Ziel ${state.ziel} Runden`;
  $('#round-eyebrow').textContent = `Runde ${runde} · Spiel ${state.spiele.length + 1} · ${ziel}`;
  $('#btn-undo').disabled = state.spiele.length === 0;

  const stand = G.stand(state);
  $('#standings').innerHTML = `<ol class="seat-list">${stand.map((p) => `
    <li class="seat seat-${p.index}">
      <span class="seat-place">${p.platz}.</span>
      <span class="seat-name">${esc(p.name)}</span>
      <span class="seat-value">${num(p.wert)}</span>
      <span class="seat-meta">${state.wertung === 'turnier' ? `Spielpunkte ${num(p.spielpunkte)} · ` : ''}Gewonnen ${p.gewonnen} · Verloren ${p.verloren}</span>
    </li>`).join('')}</ol>
    <p class="small muted standings-note">${state.wertung === 'turnier' ? 'Rang nach Turnierwertung' : 'Rang nach Spielpunkten'}</p>`;

  renderEingabe();
  renderVerlauf();
}

function renderEingabe() {
  const n = state.spielerzahl;
  const d = draft;
  const null_ = d.spiel === 'Null';
  const farbe = d.spiel !== null && !null_;
  const max = d.spiel ? MAX_SPITZEN(d.spiel) : G.SPITZEN_MAX.Farbe;
  const liste = d.hand || d.offen ? G.STUFEN_HAND : G.STUFEN_MIT_SKAT;
  const v = G.vorschau(d, state);
  const bearbeiten = editIndex !== null;

  const spielAuswahl = G.SPIELE.map((s) => ({ wert: s, label: s, checked: d.spiel === s, key: `spiel-${s}` }));
  const alleAuswahl = state.namen.map((name, i) => ({ wert: i, label: name, checked: d.alleinspieler === i, key: `alleinspieler-${i}` }));
  // Am Vierertisch mit Turnierwertung muss der Aussetzer angegeben werden (ISkO 6.3.1).
  const aussetzerHtml = G.aussetzerPflicht(state) ? `
      <fieldset class="field">
        <legend>Ausgesetzt</legend>
        <div class="segments seats">${state.namen.map((name, i) => ({ name, i })).filter(({ i }) => i !== d.alleinspieler).map(({ name, i }) => `
          <label class="seg seg-seat seat-${i}">
            <input type="radio" name="aussetzer" value="${i}" data-key="aussetzer-${i}"${d.aussetzer === i ? ' checked' : ''}>
            <span>${esc(name)}</span>
          </label>`).join('')}</div>
        <p class="hint small muted">Der Ausgesetzte gehört nicht zur Gegenpartei und erhält keine Gutschrift.</p>
      </fieldset>` : '';

  let html = `
    <form id="eingabe-form" class="entry-form" novalidate>
      <div class="card-head">
        <h2 id="eingabe-title">${bearbeiten ? `Spiel ${editIndex + 1} korrigieren` : 'Spiel eintragen'}</h2>
        ${bearbeiten ? '<span class="pill pill-warn">Korrektur</span>' : ''}
      </div>

      <fieldset class="field">
        <legend>Alleinspieler</legend>
        <div class="segments seats">${alleAuswahl.map((a, i) => `
          <label class="seg seg-seat seat-${i}">
            <input type="radio" name="alleinspieler" value="${a.wert}" data-key="${a.key}"${a.checked ? ' checked' : ''}>
            <span>${esc(a.label)}</span>
          </label>`).join('')}</div>
      </fieldset>

      ${aussetzerHtml}

      <fieldset class="field">
        <legend>Spiel</legend>
        <div class="segments">${optionen('spiel', spielAuswahl)}</div>
      </fieldset>`;

  if (farbe) {
    html += `
      <fieldset class="field">
        <legend>Mit oder ohne</legend>
        <div class="segments">${optionen('mit', [
          { wert: 'mit', label: 'Mit', checked: d.mit === true, key: 'mit-mit' },
          { wert: 'ohne', label: 'Ohne', checked: d.mit === false, key: 'mit-ohne' },
        ])}</div>
      </fieldset>
      <div class="field">
        <span class="field-label" id="spitzen-label">Spitzen</span>
        <div class="stepper">
          <button type="button" class="step" data-step="-1" data-hold data-key="step-minus" aria-label="Spitzen verringern">
            <svg class="i" aria-hidden="true"><use href="#i-minus"/></svg>
          </button>
          <input id="spitzen" class="stepper-value" type="number" inputmode="numeric" min="1" max="${max}"
            value="${esc(d.spitzen ?? '')}" data-key="spitzen" aria-labelledby="spitzen-label">
          <button type="button" class="step" data-step="1" data-hold data-key="step-plus" aria-label="Spitzen erhöhen">
            <svg class="i" aria-hidden="true"><use href="#i-plus"/></svg>
          </button>
        </div>
        <p class="hint small muted">1 bis ${max}. Der Kreuz-Bube zählt bei „mit“ mit, bei „ohne“ fehlt er.</p>
      </div>`;
  }

  html += `
      <fieldset class="field">
        <legend>Spielklasse</legend>
        <label class="check">
          <input type="checkbox" name="hand" data-key="hand"${d.hand ? ' checked' : ''}>
          <span><strong>Handspiel</strong><small class="muted">Skat nicht aufnehmen</small></span>
        </label>
        <label class="check">
          <input type="checkbox" name="offen" data-key="offen"${d.offen ? ' checked' : ''}>
          <span><strong>Ouvert</strong><small class="muted">Karten offen gespielt${farbe ? ' (immer Handspiel)' : ''}</small></span>
        </label>
      </fieldset>`;

  if (farbe && !d.offen) {
    html += `
      <fieldset class="field">
        <legend>Gewinnstufe</legend>
        <p class="hint small muted">Bei Gewinn die erreichte, bei Verlust die angesagte Stufe. Die Zahl gibt die Anzahl der Fälle an.</p>
        <div class="segments stufen">${liste.map((s) => `
          <label class="seg">
            <input type="radio" name="stufe" value="${s.stufe}" data-key="stufe-${s.stufe}"${d.stufe === s.stufe ? ' checked' : ''}>
            <span>${esc(s.label)} <small>${s.stufe} ${s.stufe === 1 ? 'Fall' : 'Fälle'}</small></span>
          </label>`).join('')}</div>
      </fieldset>`;
  }
  if (farbe && d.offen) {
    html += '<p class="hint small muted field">Ouvert zählt automatisch als Offen (7 Fälle).</p>';
  }

  html += `
      <fieldset class="field">
        <legend>Ergebnis</legend>
        <div class="segments">${optionen('gewonnen', [
          { wert: 'ja', label: 'Gewonnen', checked: d.gewonnen === true, key: 'gewonnen-ja' },
          { wert: 'nein', label: 'Verloren', checked: d.gewonnen === false, key: 'gewonnen-nein' },
        ])}</div>
      </fieldset>`;

  if (farbe) {
    html += `
      <div class="field">
        <label class="field-label" for="reizwert">Reizwert <small class="muted">(optional, 18 bis 264)</small></label>
        <input id="reizwert" class="text-input" type="number" inputmode="numeric" min="18" max="264" placeholder="ohne"
          value="${esc(d.reizwert ?? '')}" data-key="reizwert">
      </div>`;
  }

  html += `
      <section class="preview" id="vorschau" aria-live="polite" aria-label="Rechnung">${vorschauHtml(v, n)}</section>

      <div class="entry-actions">
        <button type="submit" class="primary big">${bearbeiten ? 'Korrektur speichern' : 'Spiel eintragen'}</button>
        ${bearbeiten
          ? '<button type="button" class="ghost" data-action="abbrechen">Abbrechen</button>'
          : state.spiele.length > 0 ? '<button type="button" class="ghost" data-action="beenden">Spiel beenden</button>' : ''}
      </div>
    </form>`;

  $('#eingabe').innerHTML = html;
  $('#eingabe').classList.toggle('editing', bearbeiten);
}

function vorschauHtml(v, n) {
  if (!v.ok) return `<p class="preview-missing">Noch offen: ${esc(v.fehler)}</p>`;
  const b = v.berechnung;
  const name = state.namen[v.eintrag.alleinspieler];
  const ergebnis = b.ueberreizt
    ? (b.gewonnen
      ? `Überreizt: Reizwert ${num(v.eintrag.reizwert)} nicht erreicht. Der Grundwert wird vervielfacht, das Spiel zählt als gewonnen.`
      : `Überreizt: Reizwert ${num(v.eintrag.reizwert)} nicht erreicht. Das Spiel zählt als verloren.`)
    : b.gewonnen ? 'Gewonnen' : 'Verloren';
  const gutschrift = !b.gewonnen && state.wertung === 'turnier'
    ? ` ${state.aussetzerPunkte ? 'Alle anderen' : 'Gegenspieler'} je ${n === 4 ? 30 : 40} Punkte.`
    : '';
  return `
    <p class="calc-line">${esc(b.rechenweg)}</p>
    <p class="calc-result"><strong>${esc(ergebnis)}</strong>: ${esc(name)} ${vorzeichen(b.punkte)}${esc(gutschrift)}</p>`;
}

function renderVerlauf() {
  const schritte = G.verlauf(state);
  $('#history-count').textContent = `${schritte.length} ${schritte.length === 1 ? 'Eintrag' : 'Einträge'}`;
  const ol = $('#history');
  if (schritte.length === 0) {
    ol.innerHTML = '<li class="empty muted">Noch keine Spiele eingetragen.</li>';
  } else {
    ol.innerHTML = schritte.map((s) => `
      <li class="entry">
        <div class="entry-head">
          <span class="entry-nr">Spiel ${s.nummer}</span>
          <span class="entry-round">Runde ${s.runde}</span>
          <span class="badge badge-${s.ergebnis}">${esc(s.ergebnis)}</span>
        </div>
        <h3 class="entry-title">${esc(s.titel)}</h3>
        <p class="entry-calc">${esc(s.rechenweg)}</p>
        <p class="entry-delta">Veränderung: ${s.veraenderung.length
          ? s.veraenderung.map((d) => `${esc(d.name)} ${vorzeichen(d.delta)}`).join(' · ')
          : 'keine'}</p>
        <p class="entry-stand small muted">Zwischenstand: ${s.zwischenstand.map((z) => `${esc(z.name)} ${num(z.wert)}`).join(' · ')}</p>
        <div class="entry-actions">
          <button type="button" class="ghost chip" data-action="korrigieren" data-index="${s.index}">
            <svg class="i" aria-hidden="true"><use href="#i-edit"/></svg> Korrigieren
          </button>
          <button type="button" class="ghost chip danger" data-action="loeschen" data-index="${s.index}">
            <svg class="i" aria-hidden="true"><use href="#i-trash"/></svg> Löschen
          </button>
        </div>
      </li>`).join('');
  }
  const details = $('#history-panel');
  details.open = verlaufOffen || window.matchMedia('(min-width: 960px)').matches;
}

// ---------- Endstand ----------
function renderEnde() {
  if (!state) return go('setup', { fokus: false });
  const stand = G.stand(state);
  const n = state.spielerzahl;
  const runden = Math.floor(state.spiele.length / n);
  const zielText = G.zielErreicht(state)
    ? `Ziel von ${state.ziel} Runden erreicht.`
    : 'Ohne Ziel beendet.';
  const spitze = stand.filter((p) => p.platz === 1);
  const gleichstand = spitze.length > 1 ? ' Gleichstand an der Spitze.' : '';
  $('#end-info').textContent = `${state.spiele.length} Spiele in ${runden} ${runden === 1 ? 'Runde' : 'Runden'}. ${zielText}${gleichstand}`;
  $('#ranking-mode').textContent = state.wertung === 'turnier' ? 'Turnierwertung' : 'Spielpunkte';

  const sortiert = [...stand].sort((a, b) => a.platz - b.platz || a.index - b.index);
  $('#ranking-body').innerHTML = sortiert.map((p) => `
    <tr class="${p.platz === 1 ? 'leader' : ''}">
      <td>${p.platz}.</td>
      <th scope="row"><span class="seat-dot seat-${p.index}" aria-hidden="true"></span> ${esc(p.name)}</th>
      <td class="num">${num(p.spielpunkte)}</td>
      <td class="num">${num(p.turnier)}</td>
      <td class="num">${p.gewonnen}</td>
      <td class="num">${p.verloren}</td>
    </tr>`).join('');

  $('#btn-zurueck').hidden = G.zielErreicht(state);
}

// ---------- Aktionen ----------
// Prüft die Angaben zuerst, damit der Dialog nur bei gültigen Angaben erscheint.
async function neuesSpielStarten(cfg) {
  let neu;
  try {
    neu = G.neuesSpiel(cfg);
  } catch (err) {
    toast(err.message);
    return;
  }
  if (laufend() && !(await fragen('Laufendes Spiel verwerfen?', 'Alle eingetragenen Spiele gehen verloren. Das lässt sich nicht rückgängig machen.', 'Verwerfen'))) return;
  state = neu;
  draft = newDraft();
  editIndex = null;
  store();
  go('game');
}

function eintragAbsenden(ev) {
  ev.preventDefault();
  try {
    if (editIndex !== null) state = G.aendern(state, editIndex, draft);
    else state = G.eintragen(state, draft);
    editIndex = null;
    draft = newDraft();
    store();
    if (G.zielErreicht(state)) {
      toast('Ziel erreicht. Das Spiel ist beendet.');
      go('ende');
    } else {
      update();
    }
  } catch (err) {
    toast(err.message);
  }
}

function eingabeGeaendert(t) {
  const d = draft;
  switch (t.name) {
    case 'alleinspieler':
      d.alleinspieler = Number(t.value);
      if (d.aussetzer === d.alleinspieler) d.aussetzer = null;
      break;
    case 'aussetzer': d.aussetzer = Number(t.value); break;
    case 'spiel':
      d.spiel = t.value;
      break;
    case 'mit': d.mit = t.value === 'mit'; break;
    case 'stufe': d.stufe = Number(t.value); break;
    case 'gewonnen': d.gewonnen = t.value === 'ja'; break;
    case 'hand':
      d.hand = t.checked;
      if (d.spiel !== 'Null' && !d.hand) d.offen = false;
      break;
    case 'offen':
      d.offen = t.checked;
      if (d.spiel !== 'Null' && d.offen) d.hand = true;
      break;
    default:
      return false;
  }
  passeStufe(d);
  return true;
}

function zahlenGeaendert(t) {
  const wert = t.value.trim() === '' ? null : Number(t.value);
  if (t.id === 'spitzen') draft.spitzen = wert;
  if (t.id === 'reizwert') draft.reizwert = wert;
}

function stufeSchritt(dir) {
  const max = draft.spiel ? MAX_SPITZEN(draft.spiel) : G.SPITZEN_MAX.Farbe;
  const aktuell = Number.isInteger(draft.spitzen) ? draft.spitzen : 1;
  draft.spitzen = Math.min(max, Math.max(1, aktuell + dir));
}

// Halten: Schritt wiederholt sich nach 400 ms, alle 90 ms.
let holdTimer = 0;
let holdRepeat = 0;
let holding = false;
let suppressClick = false;

function haltAus() {
  clearTimeout(holdTimer);
  clearInterval(holdRepeat);
  holdTimer = 0;
  holdRepeat = 0;
  if (holding) {
    // Der Klick nach dem Loslassen soll nicht noch einen Schritt auslösen.
    // Wird der Knopf beim Neuzeichnen ersetzt, kommt kein Klick. Dann setzt der Timer das Flag zurück.
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 350);
  }
  holding = false;
}

// ---------- Ereignisse ----------
function bindEvents() {
  // Startseite
  $('#setup-form').addEventListener('submit', (ev) => ev.preventDefault());
  $('#setup').addEventListener('input', (ev) => {
    if (ev.target.matches('.name-input')) setup.namen[Number(ev.target.dataset.i)] = ev.target.value;
  });
  $('#setup').addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.name === 'spielerzahl') setup.spielerzahl = Number(t.value);
    if (t.name === 'ziel') setup.ziel = t.value === '' ? null : Number(t.value);
    if (t.name === 'wertung') setup.wertung = t.value;
    if (t.name === 'aussetzer') setup.aussetzerPunkte = t.value === 'ja';
    if (t.name === 'ueberreizen') setup.ueberreizen = t.value;
    if (['spielerzahl', 'ziel', 'wertung', 'aussetzer', 'ueberreizen'].includes(t.name)) update();
  });
  $('#btn-start').addEventListener('click', (ev) => {
    ev.preventDefault();
    const namen = Array.from({ length: setup.spielerzahl }, (_, i) => setup.namen[i] ?? '');
    neuesSpielStarten({ namen, spielerzahl: setup.spielerzahl, ziel: setup.ziel, wertung: setup.wertung, aussetzerPunkte: setup.aussetzerPunkte, ueberreizen: setup.ueberreizen });
  });
  $('#btn-resume').addEventListener('click', () => go(state && G.zielErreicht(state) ? 'ende' : 'game'));
  $('#btn-discard').addEventListener('click', async () => {
    if (!(await fragen('Laufendes Spiel verwerfen?', 'Alle eingetragenen Spiele gehen verloren.', 'Verwerfen'))) return;
    state = null;
    store();
    update();
  });

  // Spielansicht
  $('#game').addEventListener('submit', eintragAbsenden);
  $('#game').addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.closest('#eingabe-form') && t.matches('input')) {
      if (t.type === 'number') zahlenGeaendert(t);
      else eingabeGeaendert(t);
      update();
    }
  });
  $('#game').addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.type === 'number' && t.closest('#eingabe-form')) {
      zahlenGeaendert(t);
      $('#vorschau').innerHTML = vorschauHtml(G.vorschau(draft, state), state.spielerzahl);
    }
  });
  $('#game').addEventListener('click', async (ev) => {
    const step = ev.target.closest('[data-step]');
    if (step) {
      if (suppressClick) { suppressClick = false; return; }
      stufeSchritt(Number(step.dataset.step));
      update();
      return;
    }
    const b = ev.target.closest('[data-action]');
    if (!b) return;
    const idx = Number(b.dataset.index);
    switch (b.dataset.action) {
      case 'korrigieren':
        editIndex = idx;
        draft = zuEntwurf(state.spiele[idx]);
        update();
        $('#eingabe').scrollIntoView({ block: 'start' });
        break;
      case 'loeschen': {
        const titel = G.verlauf(state).find((s) => s.index === idx)?.titel ?? 'dieses Spiel';
        if (!(await fragen('Spiel löschen?', `„${titel}“ wird aus dem Verlauf entfernt. Der Stand wird neu berechnet.`, 'Löschen'))) return;
        state = G.loeschen(state, idx);
        editIndex = null;
        draft = newDraft();
        store();
        update();
        break;
      }
      case 'abbrechen':
        editIndex = null;
        draft = newDraft();
        update();
        break;
      case 'beenden':
        go('ende');
        break;
      default:
        break;
    }
  });
  // Halten für die Spitzen-Knöpfe
  document.addEventListener('pointerdown', (ev) => {
    const b = ev.target.closest?.('[data-hold]');
    if (!b || !$('#game').contains(b)) return;
    const dir = Number(b.dataset.step);
    suppressClick = false;
    holdTimer = setTimeout(() => {
      holding = true;
      stufeSchritt(dir);
      update();
      holdRepeat = setInterval(() => { stufeSchritt(dir); update(); }, 90);
    }, 400);
  });
  document.addEventListener('pointerup', haltAus);
  document.addEventListener('pointercancel', haltAus);

  $('#btn-undo').addEventListener('click', async () => {
    const letzter = state.spiele.length - 1;
    const titel = G.verlauf(state)[0]?.titel ?? 'das letzte Spiel';
    if (!(await fragen('Letzte Aktion zurücknehmen?', `„${titel}“ wird entfernt.`, 'Zurücknehmen'))) return;
    state = G.loeschen(state, letzter);
    editIndex = null;
    draft = newDraft();
    store();
    update();
  });
  $('#btn-new').addEventListener('click', () => {
    if (state) {
      setup = { spielerzahl: state.spielerzahl, ziel: state.ziel, wertung: state.wertung, aussetzerPunkte: state.aussetzerPunkte, ueberreizen: state.ueberreizen, namen: [...state.namen] };
    }
    go('setup');
  });

  // Endstand
  $('#btn-rueckspiel').addEventListener('click', () => {
    if (!state) return;
    neuesSpielStarten({ namen: state.namen, spielerzahl: state.spielerzahl, ziel: state.ziel, wertung: state.wertung, aussetzerPunkte: state.aussetzerPunkte, ueberreizen: state.ueberreizen });
  });
  $('#btn-neu').addEventListener('click', () => {
    if (state) {
      setup = { spielerzahl: state.spielerzahl, ziel: state.ziel, wertung: state.wertung, aussetzerPunkte: state.aussetzerPunkte, ueberreizen: state.ueberreizen, namen: [...state.namen] };
    }
    go('setup');
  });
  $('#btn-zurueck').addEventListener('click', () => go('game'));

  // Verlauf merkt sich, ob er offen ist (nur auf schmalen Bildschirmen relevant)
  $('#history-panel').addEventListener('toggle', (ev) => {
    if (!window.matchMedia('(min-width: 960px)').matches) verlaufOffen = ev.target.open;
  });
}

// ---------- Start ----------
function init() {
  state = loadGame();
  if (state) {
    setup = { spielerzahl: state.spielerzahl, ziel: state.ziel, wertung: state.wertung, aussetzerPunkte: state.aussetzerPunkte, ueberreizen: state.ueberreizen, namen: [...state.namen] };
    screen = G.zielErreicht(state) ? 'ende' : 'game';
  } else {
    screen = 'setup';
  }
  bindEvents();
  render();
  window.matchMedia('(min-width: 960px)').addEventListener('change', () => render());
}

// Service Worker für den Offline-Betrieb. Er braucht einen sicheren Kontext (HTTPS oder localhost).
// Über http:// im Heimnetz läuft die App ohne Offline-Betrieb weiter.
if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Ohne Service Worker funktioniert die App trotzdem, nur ohne Offline-Betrieb.
    });
  });
}

init();
