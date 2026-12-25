(function () {
  var d = document, $ = function (s, r) { return (r || d).querySelector(s); }, all = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, save = !!(navigator.connection && navigator.connection.saveData), quiet = still || save;

  // Geteilte Tagesstrecke: der Link zeigt auf die Startseite und geht gleich weiter zur Probefahrt
  if (location.hash === '#daily' && d.body.classList.contains('home') && $('a[href="play/"]')) location.replace('play/#daily');

  // Menue auf dem Telefon
  var b = $('.burger'), nav = $('.top nav');
  if (b) {
    var set = function (o) { nav.classList.toggle('open', o); b.setAttribute('aria-expanded', o); };
    b.onclick = function () { set(!nav.classList.contains('open')); };
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); b.focus(); } });
    d.addEventListener('click', function (e) { if (!nav.contains(e.target)) set(false); });
  }

  // Filme: erst laden, wenn sie gebraucht werden, und immer anhaltbar
  function load(v) { if (v.dataset.ok) return; v.dataset.ok = 1; var n = v.dataset.src + (v.dataset.tall && matchMedia('(max-width: 820px)').matches ? '-tall' : v.dataset.tall ? '-wide' : ''); [['webm', 'video/webm; codecs="av01.0.08M.08"'], ['mp4', 'video/mp4']].forEach(function (t) { var s = d.createElement('source'); s.src = n + '.' + t[0]; s.type = t[1]; v.appendChild(s); }); v.load(); }
  all('[data-clips]').forEach(function (box) {
    var vs = all('video', box), btn = $('.stop', box), on = !quiet, seen = false;
    if (!vs.length || !btn) return;
    btn.hidden = false;
    var go = function () { btn.toggleAttribute('data-off', !on); btn.setAttribute('aria-label', on ? 'Pause the clips' : 'Play the clips'); vs.forEach(function (v) { if (on && seen) { load(v); var p = v.play(); if (p) p.catch(function () {}); } else v.pause(); }); };
    vs.forEach(function (v) { v.addEventListener('playing', function () { v.classList.add('on'); }); });
    btn.onclick = function () { on = !on; seen = true; go(); };
    var watch = function () { new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; go(); }, { threshold: .05 }).observe(box); };
    go(); if (d.readyState === 'complete') watch(); else addEventListener('load', watch);
  });

  // Vier Welten: Blaettern faehrt den Berg hinunter
  var W = $('.worlds');
  if (W && !still) {
    W.classList.add('live');
    var ws = all('.world', W), g = $('.gauge span', W), q = 0, last = '', step = +W.dataset.step;
    var run = function () { q = 0; var r = W.getBoundingClientRect(), h = innerHeight; if (r.top < h * 1.5) W.classList.add('near'); var p = Math.max(0, Math.min(1, -r.top / (r.height - h))) * (ws.length - 1 + .45);
      ws.forEach(function (w, i) { var c = i ? Math.max(0, Math.min(1, (p - i + .2) / .4)) : 1; w.style.setProperty('--c', c.toFixed(3)); w.style.setProperty('--z', Math.max(0, Math.min(1, p - i + .8)).toFixed(3)); });
      var m = Math.min((ws.length - 1) * step, Math.round(p * step / 10) * 10).toLocaleString('en-US') + ' m'; if (m !== last) g.textContent = last = m; };
    var ask = function () { if (!q) q = requestAnimationFrame(run); };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); run();
  }

  // Schwimmreifen aussuchen
  var show = $('.show');
  if (show) all('.pick input').forEach(function (i) { i.addEventListener('change', function () { var n = new Image(); n.onload = function () { show.src = n.src; show.alt = i.dataset.alt; show.classList.remove('pop'); void show.offsetWidth; show.classList.add('pop'); }; n.src = 'media/ride-' + i.value + '.webp'; }); });

  // Probefahrt: laedt erst nach dem Antippen; der Teil nach # geht unveraendert weiter
  var f = $('.frame');
  if (f) {
    var ok = /^#(S1\.[rd]\.[A-Z0-9]{2,5}\.[\w-]{2,64}\.[a-z]{2,12}\.\d{1,7}\.\d{1,2}\.[\w-]{12,2000}\.[\w-]{4}|duel-[A-Z0-9]{5}-\d{1,6})$/, start = $('.go .btn', f), say = $('.go .plate', f), close = $('.bar .btn'), fr = null, was = [start.textContent, say.textContent];
    var hash = function () { return ok.test(location.hash) ? location.hash : ''; };
    var name = function () { var h = hash(), p = h.split('.'), u = /^#duel-(\w+)-(\d+)$/.exec(h); start.textContent = was[0]; say.textContent = was[1];
      if (p[1] === 'r' && /^\d{4,5}$/.test(p[5])) { start.textContent = 'Race this run'; say.textContent = 'Your friend rode 1,400 m in ' + (p[5] / 100).toFixed(2) + ' s.'; }
      else if (p[1] === 'd' && /^\d{1,6}$/.test(p[5])) { start.textContent = 'Race this run'; say.textContent = 'Your friend made it ' + (+p[5]).toLocaleString('en-US') + ' m down the mountain.'; }
      else if (u) { start.textContent = 'Ride this track'; say.textContent = 'Track ' + u[1] + (+u[2] ? '. The mark to beat: ' + (+u[2]).toLocaleString('en-US') + ' m.' : ' is ready.'); }
      else if (location.hash === '#daily') say.textContent = 'The daily run is one track for everyone, new every day. Start the demo and tap “Daily run”.';
      else if (location.hash.length > 1 && location.hash !== '#main') say.textContent = 'This challenge link is incomplete. Ask your friend to send it again, or ride without it.'; };
    name();
    start.onclick = function () { start.disabled = true; say.textContent = 'Loading the mountain.';
      fetch('game.html', { method: 'HEAD' }).then(function (r) { if (!r.ok) throw 0; fr = d.createElement('iframe'); fr.title = 'Slidonk demo'; fr.allow = 'autoplay; fullscreen; clipboard-write; web-share; gamepad'; fr.src = 'game.html' + hash(); fr.onload = function () { fr && fr.contentWindow.focus(); }; f.classList.add('live-frame'); f.appendChild(fr); d.body.classList.add('running'); start.disabled = false; }).catch(function () { start.disabled = false; say.textContent = 'The demo did not load. Check your connection and tap the button again.'; }); };
    close.onclick = function () { if (fr) fr.remove(); fr = null; d.body.classList.remove('running'); f.classList.remove('live-frame'); name(); start.focus(); };
    var form = $('.code');
    form.onsubmit = function (e) { e.preventDefault(); var c = form.code.value.toUpperCase().replace(/[^A-Z0-9]/g, ''), p = $('p', form); if (c.length !== 5) { p.textContent = 'A track code has five letters or numbers.'; form.code.focus(); return; } p.textContent = ''; if (fr) close.onclick(); location.hash = 'duel-' + c + '-0'; name(); f.scrollIntoView({ block: 'center' }); start.focus({ preventScroll: true }); };
    addEventListener('hashchange', function () { if (fr) { if (hash()) fr.contentWindow.location.hash = hash(); } else name(); });
  }
})();
