// Alle Bewegungen der Webseite. Ohne dieses Skript bleibt jeder Text lesbar.
{
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sanft = (t) => t * t * (3 - 2 * t);
const NS = 'http://www.w3.org/2000/svg';
const neu = (name, werte, eltern) => {
  const e = document.createElementNS(NS, name);
  for (const k in werte) e.setAttribute(k, werte[k]);
  eltern?.append(e);
  return e;
};
const pfad = (p) => 'M' + p.map((q) => q.join(' ')).join('L');

/* Gondel im Kopf */
const beimScrollen = [];
let geplant = false;
const zeichne = () => { geplant = false; for (const f of beimScrollen) f(); };
const plane = () => { if (!geplant) { geplant = true; requestAnimationFrame(zeichne); } };
addEventListener('scroll', plane, { passive: true });
addEventListener('resize', plane);
beimScrollen.push(() => {
  const h = document.documentElement;
  const weit = klemm(scrollY / Math.max(1, h.scrollHeight - innerHeight));
  document.querySelectorAll('.seil').forEach((s) => s.style.setProperty('--weit', weit));
});

/* Texte und Bilder tauchen auf */
const auf = 'h2,.gross,.lauftext p,.tafeln h3,.tafeln p,.tafeln .handy,.offline svg,.offline .band>div,.privat,dl>div,figure,ol,ol li,.live-text p,.wahl,.fenster,.varianten,.brett,.treff-karte,#t-liste,.weiter h2,.weiter p,.pult,.foto,.ueber p,.mail,.spalten p,.regler,.erkennung p,.ehrlich li,details';
const augen = 'IntersectionObserver' in window && new IntersectionObserver((alle) => {
  for (const { isIntersecting, target, boundingClientRect: r } of alle) {
    if (!isIntersecting && r.top > 0) continue;
    target.classList.add('da');
    target.classList.remove('warte');
    augen.unobserve(target);
  }
}, { rootMargin: '0px 0px -9% 0px' });
const bereite = () => {
  if (ruhig || !augen) return;
  for (const e of document.querySelectorAll(auf)) {
    if (e.dataset.auf || e.closest('.schritte') || !e.offsetParent) continue;
    e.dataset.auf = 1;
    if (e.getBoundingClientRect().top < innerHeight) continue;
    const reihe = [...e.parentElement.children].filter((x) => x.matches(auf)).indexOf(e);
    e.style.setProperty('--v', Math.min(reihe, 4) * 0.09 + 's');
    e.classList.add('warte');
    augen.observe(e);
  }
};
bereite();
window.pistenblickNeu = () => { bereite(); plane(); };

/* Strecken aus der App zeichnen */
const netzZeichnen = (svg) => {
  const S = DATEN.strecken;
  for (const klasse of ['rand', 'farbe'])
    for (const id in S) {
      const [art, nr, zu, p] = S[id];
      const dick = art === 'lift' ? 3 : 6.5;
      neu('path', { d: pfad(p), 'data-nr': nr, class: `linie ${klasse} f-${art} ${zu && klasse === 'farbe' ? 'zu' : ''}`, 'stroke-width': klasse === 'rand' ? dick + 4 : dick }, svg);
    }
};
// Nummern nur dort, wo Platz ist
const nummernZeichnen = (svg, abstand = 34, mass = 1) => {
  const S = DATEN.strecken, belegt = [];
  for (const id in S) {
    const [art, nr, , p] = S[id];
    if (!nr) continue;
    const m = neu('path', { d: pfad(p) });
    const o = m.getPointAtLength(m.getTotalLength() * 0.5);
    if (belegt.some((b) => Math.hypot(b.x - o.x, b.y - o.y) < abstand)) continue;
    belegt.push(o);
    const g = neu('g', { class: `nr f-${art}`, 'data-nr': nr, transform: `translate(${o.x} ${o.y}) scale(${mass})` }, svg);
    art === 'lift' ? neu('rect', { x: -10, y: -10, width: 20, height: 20, rx: 4 }, g) : neu('circle', { r: 11.5 }, g);
    neu('text', { y: 4.7 }, g).textContent = nr;
  }
};

/* Ein Fahrer auf mehreren Strecken nacheinander. t von 0 bis 1 */
const fahrer = (teile) => {
  const alle = teile.map(([nr, art, sek, p]) => { const m = neu('path', { d: pfad(p) }); return { nr, art, sek, m, l: m.getTotalLength() }; });
  const summe = alle.reduce((s, x) => s + x.sek, 0);
  return (t) => {
    let rest = klemm(t) * summe;
    let x = alle[0];
    for (x of alle) { if (rest <= x.sek) break; rest -= x.sek; }
    const o = x.m.getPointAtLength(klemm(rest / x.sek) * x.l);
    const dann = x.nr ? x : alle.slice(alle.indexOf(x)).find((y) => y.nr) || x;
    return { x: o.x, y: o.y, nr: x.nr, art: x.art, dann };
  };
};
/* Ruft f(Sekunden) auf, solange e zu sehen ist */
const solangeSichtbar = (e, f) => {
  let an = false, zuletzt = 0, zeit = 0;
  const lauf = (z) => {
    if (!an) { zuletzt = 0; return; }
    if (zuletzt) zeit += Math.min(z - zuletzt, 60) / 1000;
    zuletzt = z;
    f(zeit);
    requestAnimationFrame(lauf);
  };
  f(0);
  if (ruhig || !augen) return;
  new IntersectionObserver(([x]) => { const war = an; an = x.isIntersecting; if (an && !war) requestAnimationFrame(lauf); }).observe(e);
};

/* Ganz oben: eine echte Runde, Pisten hinunter und mit den Bahnen wieder hinauf */
const eNetz = document.querySelector('#e-netz');
if (eNetz && typeof DATEN !== 'undefined') { netzZeichnen(eNetz); nummernZeichnen(eNetz, 46, 1.35); }
if (typeof DATEN !== 'undefined') for (const berg of document.querySelectorAll('.berg,.fenster-karte')) {
  const wo = fahrer(DATEN.runde);
  const punkte = [...berg.querySelectorAll('.punkt')].map((g) => ({ g, t: g.querySelector('text'), k: g.querySelector('.tafel'), x: +g.querySelector('text').getAttribute('x'), text: '' }));
  const beschrifte = (p, text) => {
    if (p.text === text || !p.g.getBoundingClientRect().width) return;
    p.text = text;
    p.t.textContent = text;
    const b = p.t.getComputedTextLength(), u = p.x / 44;
    p.k.setAttribute('d', `M${34 * u} ${-21 * u}H${54 * u + b}V${21 * u}H${34 * u}L${22 * u} 0Z`);
  };
  solangeSichtbar(berg, (s) => {
    const o = wo(((s / 58 + 0.06) % 1));
    const text = o.art === 'lift' ? `Du bist im Lift ${o.nr}` : o.nr ? `Du bist auf Piste ${o.nr}` : `Weiter zu ${o.dann.art === 'lift' ? 'Lift' : 'Piste'} ${o.dann.nr}`;
    for (const p of punkte) { p.g.setAttribute('transform', `translate(${o.x} ${o.y})`); beschrifte(p, text); }
  });
  document.fonts?.ready.then(() => punkte.forEach((p) => { const t = p.text; p.text = ''; if (t) beschrifte(p, t); }));
}

/* Live-Status: Am Morgen öffnet ein Lift nach dem anderen */
const lKarte = document.querySelector('#l-karte');
if (lKarte && typeof DATEN !== 'undefined') {
  netzZeichnen(lKarte);
  nummernZeichnen(lKarte, 50, 1.45);
  const ablauf = [
    ['08:15', 'E', ['E']], ['08:20', 'F', ['F', '23']], ['08:30', 'A', ['A', 'C', '1', '2', '3', '21', '22']], ['08:30', 'G', ['G', 'H', 'L', 'S1', '4', '5', '14']],
    ['08:45', 'B', ['B', '6', '7', '8']], ['08:45', 'J', ['J', '11', '12', '13', '']], ['09:00', 'I', ['I', 'M', 'S2', '15', '16', '17', '18', '19']], ['09:15', 'K', ['K', '9']],
  ];
  const liste = document.querySelector('#l-liste');
  const klappen = ablauf.map(([, nr]) => {
    const li = document.createElement('li'), b = document.createElement('b'), n = document.createElement('span'), k = document.createElement('span');
    b.textContent = nr; n.textContent = DATEN.lifte[nr]; k.className = 'klappe';
    li.append(b, n, k); liste.append(li);
    return k;
  });
  const alleNr = [...new Set(Object.values(DATEN.strecken).filter(([a, n]) => n && a !== 'lift').map(([, n]) => n))];
  let stand = -1;
  const setze = (n) => {
    if (n === stand) return;
    const vorher = stand;
    stand = n;
    const offen = new Set(ablauf.slice(0, n).flatMap((a) => a[2]));
    klappen.forEach((k, i) => { k.textContent = i < n ? 'offen' : 'zu'; k.classList.toggle('offen', i < n); });
    lKarte.querySelectorAll('.farbe').forEach((e) => e.classList.toggle('zu', !offen.has(e.dataset.nr)));
    lKarte.querySelectorAll('.nr').forEach((e) => e.classList.toggle('geschlossen', !offen.has(e.dataset.nr)));
    lKarte.querySelectorAll('.auf-licht').forEach((e) => e.remove());
    if (n === vorher + 1 && n > 0) for (const id in DATEN.strecken) {
      const [, nr, , p] = DATEN.strecken[id];
      if (nr && ablauf[n - 1][2].includes(nr)) lKarte.insertBefore(neu('path', { d: pfad(p), class: 'auf-licht' }), lKarte.querySelector('.linie'));
    }
    document.querySelector('#l-uhr').textContent = n ? ablauf[n - 1][0] : '08:00';
    document.querySelector('#l-zahl').textContent = `${alleNr.filter((x) => offen.has(x)).length} von ${alleNr.length} Pisten offen`;
  };
  if (ruhig || !augen) setze(ablauf.length);
  else solangeSichtbar(lKarte, (s) => setze(Math.min(ablauf.length, Math.floor((s % 18) / 1.35))));
}

/* Standort teilen: Drei Leute fahren zum Treffpunkt */
const leute = document.querySelector('#t-leute');
if (leute && typeof DATEN !== 'undefined') {
  const netz = document.querySelector('#t-netz');
  netzZeichnen(netz);
  nummernZeichnen(netz, 46, 1.25);
  for (const [name, x, y] of DATEN.orte) if (['Mägisalp', 'Planplatten', 'Hääggen'].includes(name)) neu('text', { x: x + (name === 'Planplatten' ? 68 : 0), y: y + { Mägisalp: 36, Planplatten: 42, Hääggen: 0 }[name], class: 'ortsname' }, netz).textContent = name;
  const ziel = [689.8, 1180];
  const z = neu('g', { transform: `translate(${ziel})` }, leute);
  neu('circle', { r: 40, class: 'ziel-welle' }, z);
  neu('circle', { r: 25, class: 'ziel-ring' }, z);
  const liste = document.querySelector('#t-liste');
  const alle = DATEN.treffen.map(([name, farbe, teile], i) => {
    const g = neu('g', {}, leute);
    const b = name === 'Du' ? 0 : name.length * 11 + 26;
    if (b) { neu('path', { d: `M0 0L-9-15H${-b / 2}V-47H${b / 2}V-15H9Z`, fill: farbe, stroke: '#fff', 'stroke-width': 3, 'stroke-linejoin': 'round' }, g); neu('text', { y: -23 }, g).textContent = name; }
    else { neu('circle', { r: 30, class: 'hof' }, g); neu('circle', { r: 16, class: 'ring' }, g); neu('circle', { r: 10, class: 'kern' }, g); }
    const li = document.createElement('li'), p = document.createElement('i'), n = document.createElement('strong'), s = document.createElement('span');
    p.style.background = farbe; n.textContent = name; li.append(p, n, s); liste.append(li);
    return { g, li, s, wo: fahrer(teile), dauer: [9, 10.5, 7.5][i], ab: b ? 0 : 0.6, platz: [[-46, -4], [46, -4], [0, 30]][i] };
  });
  solangeSichtbar(leute, (s) => {
    const t = ruhig ? 5 : s % 16;
    leute.style.opacity = ruhig ? 1 : klemm(Math.min(t / 0.5, (16 - t) / 0.5));
    for (const p of alle) {
      const o = p.wo(p.ab + (1 - p.ab) * klemm(t / p.dauer));
      // Das letzte Stück gehen alle zum Treffpunkt
      const e = sanft(klemm((t - p.dauer) / 1.2));
      const x = o.x + (ziel[0] + p.platz[0] - o.x) * e, y = o.y + (ziel[1] + p.platz[1] - o.y) * e;
      p.g.setAttribute('transform', `translate(${x} ${y})`);
      const da = e >= 1;
      const text = da ? 'am Treffpunkt' : e > 0 ? 'gleich da' : o.art === 'lift' ? `im Lift ${o.nr}` : `auf Piste ${o.nr}`;
      if (p.s.textContent !== text) { p.s.textContent = text; p.li.classList.toggle('da-ist', da); }
    }
  });
}

/* Startseite: Bild zur Tour, der Weg zeichnet sich immer wieder */
const vorschau = document.querySelector('#vorschau');
if (vorschau && typeof DATEN !== 'undefined') {
  netzZeichnen(vorschau);
  const p = ['lift-e', 'lift-f', 'lift-g', 'lift-i'].flatMap((id) => DATEN.strecken[id][3]);
  const w = neu('path', { d: pfad(p), class: 'linie route tour', 'stroke-width': 22, pathLength: 1 });
  vorschau.insertBefore(w, vorschau.querySelector('.farbe'));
  const g = neu('g', { class: 'tour-punkt', style: `offset-path:path("${pfad(p)}")` }, vorschau);
  neu('circle', { r: 44, class: 'hof' }, g); neu('circle', { r: 23, class: 'ring' }, g); neu('circle', { r: 14, class: 'kern' }, g);
}

/* Startseite: zwei Arten, Pistenblick einzubauen */
document.querySelectorAll('.wahl button').forEach((k) => k.addEventListener('click', () => {
  const art = k.dataset.art;
  document.querySelectorAll('.wahl button').forEach((e) => e.setAttribute('aria-pressed', e === k));
  document.querySelector('.fenster').dataset.art = art;
  document.querySelectorAll('.varianten p').forEach((e) => { e.hidden = e.dataset.art !== art; });
}));

/* Startseite: Vorschau des Verwaltungsbereichs */
const karte = document.querySelector('#v-karte');
if (karte && typeof DATEN !== 'undefined') {
  const $ = (id) => document.querySelector(id);
  netzZeichnen(karte);
  nummernZeichnen(karte, 58, 1.7);
  const S = Object.values(DATEN.strecken);
  const gruppe = (lift) => [...new Set(S.filter(([art, nr]) => nr && (art === 'lift') === lift).map(([, nr]) => nr))];
  const sortiert = (a, b) => a.localeCompare(b, 'de', { numeric: true });
  const zu = new Set(S.filter(([, nr, z]) => nr && z).map(([, nr]) => nr));
  const lifte = gruppe(true).sort(sortiert), pisten = gruppe(false).sort(sortiert);
  const stufen = ['gering', 'mässig', 'erheblich', 'gross', 'sehr gross'];
  let stufe = 2;
  const male = () => {
    karte.querySelectorAll('.farbe[data-nr]').forEach((e) => e.dataset.nr && e.classList.toggle('zu', zu.has(e.dataset.nr)));
    karte.querySelectorAll('.nr').forEach((e) => e.classList.toggle('geschlossen', zu.has(e.dataset.nr)));
    $('#v-zahl-l').textContent = `${lifte.filter((n) => !zu.has(n)).length} von ${lifte.length}`;
    $('#v-zahl-p').textContent = `${pisten.filter((n) => !zu.has(n)).length} von ${pisten.length}`;
    $('#v-gefahr').textContent = `Lawinengefahr: Stufe ${stufe}, ${stufen[stufe - 1]}`;
    $('#v-gefahr').className = stufe > 2 ? 'warnt' : '';
    const t = $('#v-text').value.trim();
    $('#v-hinweis').textContent = t;
    $('#v-hinweis').hidden = !t;
  };
  const schalter = (feld, nummern, art) => nummern.forEach((nr) => {
    const k = document.createElement('button');
    k.type = 'button';
    k.textContent = nr;
    const farbe = S.find((s) => s[1] === nr)[0];
    k.className = `v-knopf f-${farbe}`;
    const stand = () => { k.setAttribute('aria-pressed', !zu.has(nr)); k.setAttribute('aria-label', `${art} ${nr}, ${zu.has(nr) ? 'geschlossen' : 'offen'}`); };
    k.onclick = () => { zu.has(nr) ? zu.delete(nr) : zu.add(nr); stand(); male(); };
    stand();
    feld.append(k);
  });
  schalter($('#v-lifte'), lifte, 'Lift');
  schalter($('#v-pisten'), pisten, 'Piste');
  stufen.forEach((name, i) => {
    const k = document.createElement('button');
    k.type = 'button';
    k.className = 'v-stufe';
    k.textContent = i + 1;
    k.setAttribute('aria-label', `Stufe ${i + 1}, ${name}`);
    k.setAttribute('aria-pressed', i + 1 === stufe);
    k.onclick = () => { stufe = i + 1; [...$('#v-stufen').children].forEach((e, n) => e.setAttribute('aria-pressed', n === i)); male(); };
    $('#v-stufen').append(k);
  });
  $('#v-text').addEventListener('input', male);
  male();
}

/* Ein Tag auf der Piste: Die Kamera folgt dem Scrollen */
const tag = document.querySelector('.tag');
if (tag && typeof DATEN !== 'undefined') {
  const buehne = tag.querySelector('.buehne');
  const welt = tag.querySelector('.welt');
  const svg = welt.querySelector('svg');
  const artikel = [...tag.querySelectorAll('article')];
  const S = DATEN.strecken;
  netzZeichnen(svg);
  const fahrt = ['lift-e', 'lift-f', 'lift-g', 'lift-i'];
  const wegPunkte = fahrt.flatMap((id) => S[id][3]);
  const weg = neu('path', { d: pfad(wegPunkte), class: 'linie route', 'stroke-width': 24 }, null);
  svg.insertBefore(weg, svg.querySelector('.farbe'));
  const wegLang = weg.getTotalLength();
  weg.style.strokeDasharray = wegLang;
  // Wo auf dem Weg jede Bahn endet
  const enden = fahrt.map((_, i) => neu('path', { d: pfad(fahrt.slice(0, i + 1).flatMap((x) => S[x][3])) }).getTotalLength() / wegLang);
  const ab = neu('path', { d: pfad(S['piste-19'][3]) });
  const abLang = ab.getTotalLength();
  nummernZeichnen(svg);
  for (const [name, x, y] of DATEN.orte) neu('text', { x, y: y + 32, class: 'ortsname' }, svg).textContent = name;
  DATEN.rest.forEach(([x, y], i) => {
    const g = neu('g', { class: 'gasthaus', transform: `translate(${x} ${y - 8})`, style: `--v:${i * 0.06}s` }, svg);
    const i2 = neu('g', {}, g);
    neu('circle', { r: 15 }, i2);
    neu('path', { d: 'M-6-7v4a2.300 2.300 0 0 0 4.600 0V-7M-3.700-7V7M4.500-7c-2.300 1.200-3 4.600-2.300 7.500h2.300M4.500-7V7' }, i2);
  });
  // Freunde als Nadeln, erfunden
  [['A', 700, 1010, '#6a2bb8'], ['B', 1075, 1190, '#00705f'], ['C', 880, 1395, '#b3126e']].forEach(([n, x, y, f], i) => {
    const g = neu('g', { class: 'freund', transform: `translate(${x} ${y})`, style: `--v:${i * 0.12}s` }, svg);
    const n2 = neu('g', {}, g);
    neu('path', { d: 'M0 0C-7-11-17-17-17-28a17 17 0 0 1 34 0C17-17 7-11 0 0Z', fill: f, stroke: '#fff', 'stroke-width': 2.5 }, n2);
    neu('text', { y: -22, style: 'font-size:18px' }, n2).textContent = n;
  });
  const ich = neu('g', {}, svg);
  neu('circle', { r: 34, class: 'hof puls' }, ich);
  neu('circle', { r: 26, class: 'hof' }, ich);
  neu('circle', { r: 14, class: 'ring' }, ich);
  neu('circle', { r: 8.5, class: 'kern' }, ich);

  const [zeichen, vor, name] = [...tag.querySelectorAll('.anzeige b,.anzeige span,.anzeige strong')];
  const netz = tag.querySelector('.netz span');
  let gezeigt = '';
  const zeige = (art, nr, v, n) => {
    if (gezeigt === nr + v + n) return;
    gezeigt = nr + v + n;
    zeichen.className = 'f-' + art;
    zeichen.textContent = nr;
    vor.textContent = v;
    name.textContent = n;
  };
  const bahn = [['E', 'Meiringen–Reuti'], ['F', 'Reuti–Bidmi'], ['G', 'Bidmi–Mägisalp'], ['I', 'Eagle-Express']];

  // Je Schritt: Mitte und Breite des Ausschnitts, Fahrt auf dem Weg, Fahrt auf Piste 19
  const bei = (p) => { const q = weg.getPointAtLength(p * wegLang); return [q.x, q.y]; };
  const beiAb = (p) => { const q = ab.getPointAtLength(p * abLang); return [q.x, q.y]; };
  const halt = [
    { m: [1300, 2030], b: 520, w: 0, a: 0, r: 0 },
    { m: [960, 1425], b: 1750, w: 0, a: 0, r: 1 },
    { m: null, b: 620, w: 0.55, a: 0, r: 1 },
    { m: [930, 960], b: 720, w: 1, a: 0.1, r: 0 },
    { m: [850, 1300], b: 1050, w: 1, a: 0.42, r: 0 },
    { m: [900, 1220], b: 800, w: 1, a: 0.6, r: 0 },
    { m: null, b: 600, w: 1, a: 0.85, r: 0 },
  ];
  const wo = (h) => (h.a > 0 ? beiAb(h.a) : bei(h.w));
  beimScrollen.push(() => {
    const H = innerHeight;
    const kasten = tag.getBoundingClientRect();
    if (kasten.bottom < -50 || kasten.top > H + 50 || !tag.offsetParent) return;
    // Schritt als Kommazahl: 1.0 heisst, Karte 1 steht in der Mitte
    const hoch = artikel[0].offsetHeight;
    let s = klemm((H / 2 - kasten.top) / hoch - 0.5, 0, artikel.length - 1);
    if (ruhig) s = Math.round(s);
    const i = Math.min(Math.floor(s), halt.length - 2);
    // Rund um jede Karte ruht die Kamera kurz
    const t = sanft(klemm((s - i - 0.15) / 0.7));
    const [A, B] = [halt[i], halt[i + 1]];
    const mix = (x, y) => x + (y - x) * t;
    const w = mix(A.w, B.w);
    const a = mix(A.a, B.a);
    const oben = w >= 0.999;
    const ort = oben && a > 0 ? beiAb(a) : bei(w);
    const ziel = (h) => (h.b > 1700 && innerWidth <= 760 ? [1010, 1130] : h.m || ort);
    const mA = ziel(A), mB = ziel(B);
    const mitte = [mix(mA[0], mB[0]), mix(mA[1], mB[1])];
    const schmal = innerWidth <= 760;
    const BW = buehne.clientWidth, BH = buehne.clientHeight;
    // Freier Platz neben oder über der Karte
    const frei = schmal ? { x: BW / 2, y: BH * 0.33, b: BW * 1.15 } : { x: BW / 2, y: BH * 0.53, b: BW };
    const k = Math.max(frei.b / mix(A.b, B.b), BW / 1800, BH / 2280);
    // Auf dem Handy darf der untere Bildrand bei der Wegübersicht hinter die Karte rutschen
    const tief = schmal ? BH * 0.32 * klemm(1 - Math.abs(s - 1)) : 0;
    const x = klemm(frei.x - mitte[0] * k, BW - 1800 * k, 0);
    const y = klemm(frei.y - mitte[1] * k, BH - 2280 * k - tief, 0);
    welt.style.transform = `translate(${x}px,${y}px) scale(${k})`;
    ich.setAttribute('transform', `translate(${ort[0]} ${ort[1]}) scale(${klemm(1 / k, 0.7, 1.5)})`);
    // Der Weg zeichnet sich
    const r = i === 0 ? t : 1;
    weg.style.strokeDashoffset = wegLang * (1 - r);
    weg.style.opacity = i >= 2 ? (i === 2 ? 1 - t : 0) : 1;
    const stufe = Math.round(s);
    welt.classList.toggle('blass', stufe === 1 || stufe === 2);
    welt.classList.toggle('essen', stufe === 4);
    welt.classList.toggle('freunde', stufe === 5);
    buehne.classList.toggle('weg', stufe === 6);
    netz.textContent = stufe === 6 ? 'Kein Empfang' : 'Empfang';
    if (stufe === 1 && w < 0.02) zeige('lift', 'E', 'Nach Alpen Tower', 'etwa 38 min');
    else if (w < 0.02) zeige('lift', 'E', 'Du bist bei', 'Meiringen');
    else if (oben && a > 0) zeige('rot', '19', 'Du bist auf', 'Piste 19, rot');
    else { const n = klemm(enden.findIndex((e) => w <= e + 0.001), 0, 3); zeige('lift', bahn[n][0], 'Du bist im Lift', bahn[n][1]); }
  });
}

/* Piste 9 im Gelände und auf dem Panorama */
const regler = document.querySelector('#fahrt-regler');
if (regler && typeof DATEN !== 'undefined') {
  const { geo, anker } = DATEN.neun;
  const [la0, lo0] = geo[0];
  const meter = geo.map(([la, lo]) => [(lo - lo0) * 111320 * Math.cos((la0 * Math.PI) / 180), -(la - la0) * 111320]);
  const g = (i, f) => f(...meter.map((p) => p[i]));
  const [x0, x1, y0, y1] = [g(0, Math.min), g(0, Math.max), g(1, Math.min), g(1, Math.max)];
  const k = Math.min(500 / (x1 - x0), 400 / (y1 - y0));
  const flach = meter.map(([x, y]) => [300 + (x - (x0 + x1) / 2) * k, 260 + (y - (y0 + y1) / 2) * k]);
  const o = document.querySelector('#oben-svg');
  const u = document.querySelector('#bild-svg');
  // Gitter mit 250 m Abstand
  let gitter = '';
  for (let x = 300 % (250 * k); x < 600; x += 250 * k) gitter += `M${x} 0V520`;
  for (let y = 260 % (250 * k); y < 520; y += 250 * k) gitter += `M0 ${y}H600`;
  neu('path', { d: gitter, stroke: '#b8d4ec', 'stroke-width': 1.5 }, o);
  const beschrifte = (x, y, t) => { neu('text', { x, y, 'font-size': 17, 'font-weight': 700, fill: '#0d2c4a' }, o).textContent = t; };
  beschrifte(16, 30, 'Norden ist oben');
  neu('path', { d: `M16 500h${250 * k}`, stroke: '#0d2c4a', 'stroke-width': 5 }, o);
  beschrifte(16, 488, '250 m');
  const linie = (s, p, d) => { neu('path', { d: pfad(p), fill: 'none', stroke: '#fff', 'stroke-width': d + 6, 'stroke-linejoin': 'round' }, s); return neu('path', { d: pfad(p), fill: 'none', stroke: '#e2182d', 'stroke-width': d, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, s); };
  const oben = linie(o, flach, 8), unten = linie(u, DATEN.strecken['piste-9'][3], 7);
  const punkt = (s, f) => { const e = neu('g', {}, s); neu('circle', { r: 26 * f, class: 'hof' }, e); neu('circle', { r: 14 * f, class: 'ring' }, e); neu('circle', { r: 8.5 * f, class: 'kern' }, e); return e; };
  const p1 = punkt(o, 1), p2 = punkt(u, 0.91);
  const alle = [[0, 0], ...anker.filter(([e]) => e > 0 && e < 1), [1, 1]];
  const umrechnen = (e) => { const i = Math.max(1, alle.findIndex((a) => a[0] >= e)); const [a, b] = [alle[i - 1], alle[i]]; return a[1] + ((e - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); };
  const bis = [0];
  for (let i = 1; i < meter.length; i++) bis.push(bis[i - 1] + Math.hypot(meter[i][0] - meter[i - 1][0], meter[i][1] - meter[i - 1][1]));
  const setze = () => {
    const e = regler.value / 1000;
    const q = oben.getPointAtLength(e * oben.getTotalLength());
    const r = unten.getPointAtLength(umrechnen(e) * unten.getTotalLength());
    p1.setAttribute('transform', `translate(${q.x} ${q.y})`);
    p2.setAttribute('transform', `translate(${r.x} ${r.y})`);
    const m = e * bis.at(-1);
    const i = Math.max(1, bis.findIndex((b) => b >= m - 1e-6));
    const t = (m - bis[i - 1]) / (bis[i] - bis[i - 1]);
    const wert = (n) => geo[i - 1][n] + (geo[i][n] - geo[i - 1][n]) * t;
    document.querySelector('#wert-ort').textContent = `${wert(0).toFixed(5)}° N, ${wert(1).toFixed(5)}° O`;
    document.querySelector('#wert-hoehe').textContent = `${Math.round(wert(2))} m ü. M.`;
  };
  setze();
  // Fährt von selbst, bis jemand den Regler anfasst
  let selbst = !ruhig, sichtbar = false, zuletzt = 0, lage = 0.38;
  for (const was of ['pointerdown', 'keydown', 'input']) regler.addEventListener(was, () => { selbst = false; setze(); });
  const lauf = (z) => {
    if (!selbst || !sichtbar) { zuletzt = 0; return; }
    if (zuletzt) { lage += Math.min(z - zuletzt, 60) / 13000; if (lage > 1.12) lage = 0; /* unten kurz warten, dann oben neu starten */ regler.value = Math.min(lage, 1) * 1000; setze(); }
    zuletzt = z;
    requestAnimationFrame(lauf);
  };
  if (augen) new IntersectionObserver(([e]) => { const war = sichtbar; sichtbar = e.isIntersecting; if (sichtbar && !war) requestAnimationFrame(lauf); }).observe(regler.closest('.doppel'));
}
plane();
}
