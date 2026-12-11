/* Feuerwehr Limbach — Verhalten der Website. Kein Framework, keine externen Quellen.
   Alles respektiert „Bewegung reduzieren" (prefers-reduced-motion). */
(() => {
  // Basis-URL von assets/ aus dem eigenen Skriptpfad (funktioniert auch im Unterordner).
  const skriptBasis = (document.currentScript?.src || '').replace(/js\/site\.js.*$/, '');
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // --- Hauptmenü ------------------------------------------------------------
  const mk = $('.menue-knopf'), nv = $('#hauptmenue');
  mk?.addEventListener('click', () => {
    const offen = nv.toggleAttribute('data-offen');
    mk.setAttribute('aria-expanded', String(offen));
    mk.setAttribute('aria-label', offen ? 'Menü schließen' : 'Menü öffnen');
  });
  const schalter = $$('.nav-schalter');
  const zu = (ausser) => schalter.forEach((s) => s !== ausser && s.setAttribute('aria-expanded', 'false'));
  schalter.forEach((s) => {
    // Am Desktop zusätzlich bei Mausüber öffnen, wie im alten Menü. Ein Klick direkt
    // danach soll das gerade geöffnete Menü nicht gleich wieder schließen.
    let hoverAuf = 0;
    s.addEventListener('click', () => {
      const o = s.getAttribute('aria-expanded') === 'true';
      if (o && Date.now() - hoverAuf < 600) return;
      zu(s); s.setAttribute('aria-expanded', String(!o));
    });
    const li = s.parentElement;
    // Kurze Gnadenfrist beim Verlassen: der Weg vom Menüpunkt ins Megamenü führt über den Kopf.
    let zuTimer = null;
    li.addEventListener('mouseenter', () => {
      if (!matchMedia('(min-width: 1081px)').matches) return;
      clearTimeout(zuTimer);
      if (s.getAttribute('aria-expanded') !== 'true') { zu(s); s.setAttribute('aria-expanded', 'true'); hoverAuf = Date.now(); }
    });
    li.addEventListener('mouseleave', () => {
      if (!matchMedia('(min-width: 1081px)').matches) return;
      zuTimer = setTimeout(() => s.setAttribute('aria-expanded', 'false'), 280);
    });
    // Tastatur: verlässt der Fokus Menüpunkt und Megamenü (Tab weiter), schließt das Menü.
    li.addEventListener('focusout', (e) => {
      if (e.relatedTarget && !li.contains(e.relatedTarget)) s.setAttribute('aria-expanded', 'false');
    });
    // Fläche unter dem Menü (.mega::after, Ziel ist .mega selbst): Maus darauf oder Klick schließt.
    const mega = s.nextElementSibling;
    if (mega) {
      mega.addEventListener('mouseover', (e) => {
        clearTimeout(zuTimer);
        if (e.target === mega && matchMedia('(min-width: 1081px)').matches) zuTimer = setTimeout(() => s.setAttribute('aria-expanded', 'false'), 280);
      });
      mega.addEventListener('click', (e) => { if (e.target === mega) s.setAttribute('aria-expanded', 'false'); });
    }
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.nav-gruppe')) zu(null); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const o = $('.nav-schalter[aria-expanded="true"]');
    if (o) { o.setAttribute('aria-expanded', 'false'); o.focus(); }
  });

  // Fachbegriffe: Erklärung über dem Wort, am Rand in den sichtbaren Bereich schieben (--v).
  document.querySelectorAll('.begriff').forEach((b) => ['mouseenter', 'focus'].forEach((t) => b.addEventListener(t, () => {
    const tip = b.querySelector('.begriff-text');
    b.style.setProperty('--v', '0px');
    const r = tip.getBoundingClientRect(), rand = 8;
    const v = r.left < rand ? rand - r.left : (r.right > innerWidth - rand ? innerWidth - rand - r.right : 0);
    b.style.setProperty('--v', v + 'px');
  })));

  // --- Bühne (Hero-Slider) ----------------------------------------------------
  const buehne = $('[data-buehne]');
  if (buehne) {
    const folien = $$('.folie', buehne), punkte = $$('[data-gehe]', buehne);
    const pause = $('[data-pause]', buehne);
    let i = 0, uhr = null, laeuft = !ruhig;
    const flaeche = $('.wischer', buehne), balken = $('.folien-fortschritt', buehne);
    const setze = () => {
      folien.forEach((f, k) => { f.classList.toggle('ist-aktiv', k === i); f.setAttribute('aria-hidden', String(k !== i)); });
      // Das nächste Bild schon vorladen, damit es unter dem Wischer bereitsteht.
      const vorladen = () => folien.forEach((f, k) => f.classList.toggle('bereit', k === (i + 1) % folien.length));
      // Erst nach dem Laden der Seite, damit das nächste Bild nicht mit dem ersten konkurriert.
      if (document.readyState === 'complete') vorladen(); else addEventListener('load', vorladen, { once: true });
      punkte.forEach((p, k) => p.setAttribute('aria-current', String(k === i)));
    };
    const fortschritt = () => {
      if (!balken) return;
      balken.classList.remove('laeuft'); void balken.offsetWidth;
      if (laeuft) balken.classList.add('laeuft');
    };
    // Wechsel unter dem Wischer: erst fährt der Balken ins Bild, in seiner Mitte tauscht das Foto.
    const zeige = (n, sofort = false) => {
      const neu = (n + folien.length) % folien.length;
      if (neu === i && !sofort) return;
      i = neu;
      folien[i].classList.add('bereit');
      if (sofort || ruhig) { setze(); return; }
      flaeche.classList.remove('laeuft'); void flaeche.offsetWidth; flaeche.classList.add('laeuft');
      setTimeout(() => {
        setze();
        folien[i].classList.add('ist-neu');
        setTimeout(() => folien.forEach((f) => f.classList.remove('ist-neu')), 1300);
      }, 700);
      setTimeout(() => flaeche.classList.remove('laeuft'), 1450);
      fortschritt();
    };
    const takt = () => { clearInterval(uhr); if (laeuft) uhr = setInterval(() => zeige(i + 1), 7000); fortschritt(); };
    const setzeLauf = (an) => {
      laeuft = an; takt();
      pause.setAttribute('aria-label', an ? 'Bildwechsel anhalten' : 'Bildwechsel starten');
      pause.dataset.zustand = an ? 'laeuft' : 'steht';
    };
    $('[data-vor]', buehne)?.addEventListener('click', () => { zeige(i + 1); takt(); });
    $('[data-zurueck]', buehne)?.addEventListener('click', () => { zeige(i - 1); takt(); });
    punkte.forEach((p) => p.addEventListener('click', () => { zeige(+p.dataset.gehe); takt(); }));
    pause?.addEventListener('click', () => setzeLauf(!laeuft));
    // Beim Lesen nicht wegspringen: Tastaturfokus oder Maus über der Bühne hält an.
    const halt = () => { clearInterval(uhr); balken?.classList.remove('laeuft'); };
    buehne.addEventListener('focusin', halt);
    buehne.addEventListener('focusout', takt);
    buehne.addEventListener('mouseenter', halt);
    buehne.addEventListener('mouseleave', takt);
    zeige(0, true); setzeLauf(laeuft);
  }

  // --- Einsatzticker: Pfeile -----------------------------------------------------
  $$('[data-bahn]').forEach((bahn) => {
    const box = bahn.closest('.ticker');
    const schritt = () => Math.max(260, bahn.clientWidth * 0.8);
    $('[data-bahn-vor]', box)?.addEventListener('click', () => bahn.scrollBy({ left: schritt(), behavior: ruhig ? 'auto' : 'smooth' }));
    $('[data-bahn-zurueck]', box)?.addEventListener('click', () => bahn.scrollBy({ left: -schritt(), behavior: ruhig ? 'auto' : 'smooth' }));
  });

  // --- Einblenden beim Scrollen, Zähler -----------------------------------------
  const zaehle = (el) => {
    const ziel = +el.dataset.zaehler, start = performance.now(), dauer = 1400;
    if (ruhig) { el.textContent = ziel; return; }
    const tick = (t) => {
      const p = Math.min(1, (t - start) / dauer);
      el.textContent = Math.round(ziel * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window && !ruhig) {
    const io = new IntersectionObserver((eintraege) => eintraege.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('ist-da');
      if (e.target.dataset.zaehler) zaehle(e.target);
      io.unobserve(e.target);
    }), { rootMargin: '0px 0px -12% 0px' });
    $$('.einblenden, .bild-auftritt, .strichliste, .mauer-saeulen, [data-zaehler]').forEach((el) => io.observe(el));
  } else {
    $$('.einblenden, .bild-auftritt, .strichliste, .mauer-saeulen').forEach((el) => el.classList.add('ist-da'));
  }

  // --- Lottie: nur laden, wenn es auf der Seite welche gibt ------------------------
  const lotties = $$('[data-lottie]');
  if (lotties.length) {
    const basis = skriptBasis;
    const s = document.createElement('script');
    s.src = basis + 'js/lottie_light.min.js';
    s.onload = () => lotties.forEach((el) => {
      const a = window.lottie.loadAnimation({
        container: el, renderer: 'svg', loop: true, autoplay: false,
        path: basis + 'lottie/' + el.dataset.lottie + '.json',
      });
      a.addEventListener('DOMLoaded', () => {
        if (ruhig) { a.goToAndStop(+(el.dataset.stand || 14), true); return; }
        if (el.dataset.versatz) a.goToAndStop(+el.dataset.versatz, true);
        // Nur abspielen, solange sichtbar — spart Akku auf dem Handy.
        new IntersectionObserver(([e]) => (e.isIntersecting ? a.play() : a.pause())).observe(el);
      });
    });
    const holen = () => document.head.append(s);
    if (document.readyState === 'complete') setTimeout(holen, 300);
    else addEventListener('load', () => setTimeout(holen, 300), { once: true });
  }
})();

// Einsatz-Jahresleiste (mobil eine scrollbare Zeile): aktuellen Einsatz in die Mitte holen
(function () {
  var a = document.querySelector('.ek-jahr a.ist'); if (!a) return;
  var o = a.closest('ol'); if (o.scrollWidth <= o.clientWidth) return;
  o.scrollLeft += a.getBoundingClientRect().left - o.getBoundingClientRect().left - o.clientWidth / 2;
})();

// Slider-Steuerung (Desktop): oben bündig mit der blauen Box, unten bündig mit dem 112-Feld
// der Schnellleiste. Die Leiste klebt am Fenster, darum nach Fensterhöhe neu ausrichten.
(function () {
  var st = document.querySelector('.buehne-steuer'), feld = document.querySelector('.buehne-feld'),
      notruf = document.querySelector('.schnell-112'), buehne = document.querySelector('.buehne');
  if (!st || !feld || !notruf || !buehne) return;
  var mq = window.matchMedia('(min-width: 901px)');
  function setzen() {
    st.style.top = st.style.height = '';
    if (!mq.matches || getComputedStyle(notruf).display === 'none') return;
    var y = window.scrollY, oben = feld.getBoundingClientRect().top + y,
        unten = notruf.getBoundingClientRect().bottom;          // fest am Fenster: Seitenposition oben
    var h = unten - oben;
    if (h < 44 || h > 120) return;                              // passt nicht sinnvoll → CSS-Standard
    st.style.top = (oben - (buehne.getBoundingClientRect().top + y)) + 'px';
    st.style.height = h + 'px';
  }
  setzen(); addEventListener('resize', setzen); addEventListener('load', setzen);
})();

// Bürger-Info: Wasservorrat = 2 Liter × Personen × Tage, dazu die Zahl der Getränkekisten (12 × 1 Liter)
document.querySelectorAll('[data-vorrat]').forEach(function (f) {
  var bild = f.querySelector('[data-kisten]'), zahl = f.querySelector('[data-kisten-zahl]');
  var kiste = '<svg viewBox="0 0 40 34"><rect x="2" y="12" width="36" height="20" rx="2"/><path d="M8 12V5h4v7M18 12V5h4v7M28 12V5h4v7"/></svg>';
  function rechnen() {
    var p = Math.min(12, Math.max(1, parseInt(f.personen.value, 10) || 1));
    var l = 2 * p * parseInt(f.querySelector('[name=tage]:checked').value, 10), k = Math.ceil(l / 12);
    f.liter.value = l; zahl.textContent = k; bild.innerHTML = new Array(k + 1).join(kiste);
  }
  f.addEventListener('input', rechnen);
  f.addEventListener('change', rechnen);
  f.querySelectorAll('[data-schritt]').forEach(function (b) {
    b.addEventListener('click', function () {
      f.personen.value = Math.min(12, Math.max(1, (parseInt(f.personen.value, 10) || 1) + +b.dataset.schritt)); rechnen();
    });
  });
  rechnen();
});

// Bürger-Info: Sirenensignale verkürzt anhören (Web Audio, nur auf Knopfdruck)
(function () {
  var knoepfe = document.querySelectorAll('[data-ton]');
  var AC = window.AudioContext || window.webkitAudioContext;
  if (!knoepfe.length || !AC) return;
  var ctx, laeuft = null;
  function stopp() { if (laeuft) { laeuft.osc.stop(); laeuft.knopf.querySelector('span').textContent = 'Anhören'; laeuft.knopf.classList.remove('spielt'); laeuft = null; } }
  knoepfe.forEach(function (k) {
    k.hidden = false;
    k.addEventListener('click', function () {
      var war = laeuft && laeuft.knopf === k; stopp(); if (war) return;
      ctx = ctx || new AC();
      var osc = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime, d = 8;
      osc.type = 'sine'; osc.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.15);
      if (k.dataset.ton === 'warnung') {                  // auf- und abschwellend
        for (var i = 0; i < 4; i++) { osc.frequency.setValueAtTime(330, t + i * 2); osc.frequency.linearRampToValueAtTime(520, t + i * 2 + 1); osc.frequency.linearRampToValueAtTime(330, t + i * 2 + 2); }
      } else if (k.dataset.ton === 'entwarnung') {        // Dauerton
        osc.frequency.setValueAtTime(440, t);
      } else {                                            // Dauerton, zweimal unterbrochen
        osc.frequency.setValueAtTime(440, t);
        [[2, 3], [5, 6]].forEach(function (p) { g.gain.setValueAtTime(0.12, t + p[0]); g.gain.linearRampToValueAtTime(0.0001, t + p[0] + 0.1); g.gain.setValueAtTime(0.0001, t + p[1]); g.gain.linearRampToValueAtTime(0.12, t + p[1] + 0.1); });
      }
      g.gain.setValueAtTime(0.12, t + d - 0.2); g.gain.linearRampToValueAtTime(0.0001, t + d);
      osc.start(t); osc.stop(t + d);
      laeuft = { osc: osc, knopf: k }; k.classList.add('spielt'); k.querySelector('span').textContent = 'Stopp';
      osc.onended = function () { if (laeuft && laeuft.osc === osc) { laeuft = null; k.classList.remove('spielt'); k.querySelector('span').textContent = 'Anhören'; } };
    });
  });
})();
