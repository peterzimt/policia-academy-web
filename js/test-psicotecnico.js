/* Test psicotécnico gratis (sin cuenta) — /test-psicotecnico-gratis.html
   Lee /data/test-psicotecnico-gratis.json, corrige al momento, explica cada
   respuesta y da la nota con la fórmula de Policía Nacional: A − E/(n−1).
   Guarda en localStorage solo el último resultado (clave pa_psico_test_gratis),
   para proponer la app en la segunda visita. */
(function () {
  'use strict';
  var root = document.getElementById('tp-app');
  if (!root) return;
  var KEY = 'pa_psico_test_gratis';
  var APP = 'https://alumno.policia.academy';
  var LETRAS = ['A', 'B', 'C', 'D'];
  var preguntas = [], i = 0, resp = [], t0 = 0, tFin = 0;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(n, d) { return n.toFixed(d).replace('.', ','); }
  function leer() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function guardar(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* modo privado */ } }

  // Ficha de dominó vertical (arriba / abajo) en SVG
  var PIPS = { 0: [], 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] };
  function mitad(n, y0) {
    return PIPS[n].map(function (p) { return '<circle cx="' + (10 + p[0] * 9) + '" cy="' + (y0 + 9 + p[1] * 9) + '" r="3.2" fill="#0A1A38"/>'; }).join('');
  }
  function ficha(f, cls) {
    return '<svg class="' + (cls || 'tp-ficha') + '" viewBox="0 0 38 74" role="img" aria-label="Ficha ' + f[0] + ' arriba y ' + f[1] + ' abajo">' +
      '<rect x="1" y="1" width="36" height="72" rx="7" fill="#F0F4FF" stroke="#FDB813" stroke-width="1.5"/>' +
      '<line x1="6" y1="37" x2="32" y2="37" stroke="#0A1A38" stroke-width="1.5"/>' + mitad(f[0], 1) + mitad(f[1], 37) + '</svg>';
  }
  function hueco() {
    return '<svg class="tp-ficha" viewBox="0 0 38 74" role="img" aria-label="Ficha que falta"><rect x="1" y="1" width="36" height="72" rx="7" fill="none" stroke="#FDB813" stroke-width="1.5" stroke-dasharray="4 3"/><text x="19" y="44" text-anchor="middle" font-size="20" font-weight="800" fill="#FDB813">?</text></svg>';
  }
  function etiqueta(q, o) { return q.formato === 'domino' ? o[0] + ' arriba y ' + o[1] + ' abajo' : String(o); }

  function inicio() {
    var prev = leer();
    var h = '<p class="tp-tipo">Test psicotécnico gratis</p>' +
      '<h2 style="margin: 8px 0 10px;">10 preguntas, sin límite de tiempo</h2>' +
      '<p>Contesta cada pregunta y verás al momento si has acertado y por qué. Si no la sabes, déjala en blanco: en el examen, los errores restan.</p>';
    if (prev && prev.fecha) {
      h += '<div class="tp-cta"><h3>Ya hiciste este test</h3><p>El ' + esc(prev.fecha) + ' sacaste ' + prev.aciertos + ' de ' + prev.total +
        '. Las preguntas de esta página son siempre las mismas: para seguir entrenando con preguntas nuevas cada vez, crea tu cuenta en la app.</p>' +
        '<div class="cta-row"><a class="btn btn-primary" href="' + APP + '">Crear mi cuenta</a><button type="button" class="btn btn-ghost" data-act="start">Repetir el test</button></div></div>';
    } else {
      h += '<div class="cta-row" style="margin-top: 18px;"><button type="button" class="btn btn-primary btn-lg" data-act="start">Empezar el test</button></div>';
    }
    root.innerHTML = h;
  }

  function pintar() {
    var q = preguntas[i];
    var largas = q.opciones.some(function (o) { return etiqueta(q, o).length > 14; });
    var h = '<div class="tp-top"><span class="tp-tipo">' + esc(q.tipo) + '</span><span>Pregunta ' + (i + 1) + ' de ' + preguntas.length + '</span></div>' +
      '<div class="tp-bar"><i style="width:' + (i / preguntas.length * 100) + '%"></i></div>' +
      '<p class="tp-q">' + esc(q.enunciado) + '</p>';
    if (q.serie) h += '<div class="tp-serie">' + q.serie.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '<span class="tp-hueco">?</span></div>';
    if (q.fichas) h += '<div class="tp-fichas">' + q.fichas.map(function (f) { return ficha(f); }).join('') + hueco() + '</div>';
    h += '<div class="tp-opts' + (largas && q.formato !== 'domino' ? ' tp-largas' : '') + '">' + q.opciones.map(function (o, k) {
      var body = q.formato === 'domino' ? ficha(o) : '<span>' + esc(o) + '</span>';
      return '<button type="button" class="tp-opt" data-k="' + k + '" aria-label="' + LETRAS[k] + ': ' + esc(etiqueta(q, o)) + '"><b>' + LETRAS[k] + '</b>' + body + '</button>';
    }).join('') + '</div>' +
      '<button type="button" class="tp-blank" data-act="blank">No lo sé: dejarla en blanco</button><div id="tp-after"></div>';
    root.innerHTML = h;
  }

  function contestar(k) {
    var q = preguntas[i];
    if (resp[i] !== undefined) return;
    resp[i] = k;
    root.querySelectorAll('.tp-opt').forEach(function (b, j) {
      b.disabled = true;
      if (j === q.correcta) b.classList.add('ok'); else if (j === k) b.classList.add('ko');
    });
    var bl = root.querySelector('.tp-blank'); if (bl) bl.remove();
    var titulo = k === null ? 'En blanco.' : k === q.correcta ? 'Correcto.' : 'No es esa.';
    var ult = i === preguntas.length - 1;
    document.getElementById('tp-after').innerHTML =
      '<div class="tp-exp"><strong>' + titulo + ' La respuesta es ' + LETRAS[q.correcta] + ' (' + esc(etiqueta(q, q.opciones[q.correcta])) + ').</strong> ' + esc(q.explicacion) + '</div>' +
      '<button type="button" class="btn btn-primary btn-block tp-next" data-act="next">' + (ult ? 'Ver mi resultado' : 'Siguiente pregunta') + '</button>';
    root.querySelector('.tp-next').focus({ preventScroll: true });
  }

  function resultado() {
    tFin = Date.now();
    var A = 0, E = 0, B = 0;
    preguntas.forEach(function (q, j) { if (resp[j] === null) B++; else if (resp[j] === q.correcta) A++; else E++; });
    var P = preguntas.length, nota = (A - E / 3) * 10 / P;
    var seg = Math.round((tFin - t0) / 1000), min = Math.floor(seg / 60), porPregunta = Math.round(seg / P);
    var d = new Date(), fecha = d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear();
    guardar({ fecha: fecha, aciertos: A, errores: E, blancos: B, total: P });
    var h = '<div class="tp-score"><p class="tp-tipo">Tu resultado</p><div class="tp-big">' + A + ' / ' + P + '</div>' +
      '<div class="tp-stats"><div><strong>' + A + '</strong><span>aciertos</span></div><div><strong>' + E + '</strong><span>errores</span></div><div><strong>' + B + '</strong><span>en blanco</span></div></div>' +
      '<p>Nota con la fórmula de Policía Nacional, [A − E/3] × 10/P: <strong style="color: var(--text);">' + fmt(nota, 2) + '</strong></p>' +
      '<p class="tp-note">Has tardado ' + (min ? min + ' min ' : '') + (seg % 60) + ' s, unos ' + porPregunta + ' s por pregunta. En el psicotécnico de Policía Nacional de las últimas promociones hubo unos 42 s por pregunta (40 preguntas en unos 28 minutos).</p></div>' +
      '<ul class="tp-review">' + preguntas.map(function (q, j) {
        var c = resp[j] === null ? 'bl' : resp[j] === q.correcta ? 'ok' : 'ko', ic = c === 'ok' ? '✓' : c === 'ko' ? '✗' : '–';
        return '<li class="' + c + '"><i aria-hidden="true">' + ic + '</i><span>' + (j + 1) + '. ' + esc(q.tipo) + ': ' + esc(etiqueta(q, q.opciones[q.correcta])) + '</span></li>';
      }).join('') + '</ul>' +
      '<div class="tp-cta"><h3>Sigue entrenando con preguntas nuevas</h3>' +
      '<p>En la app tienes el método de cada tipo de pregunta en lecciones cortas y tests que se generan cada vez, con la explicación de cada respuesta. Crea tu cuenta y empieza: la sección de psicotécnicos es Premium (9,99\u00a0€/mes o 89,99\u00a0€/año) y en iOS y Android tienes 7 días de prueba.</p>' +
      '<div class="cta-row"><a class="btn btn-primary" href="' + APP + '">Crear mi cuenta</a><a class="btn btn-ghost" href="/libros.html">Prefiero los libros</a></div></div>' +
      '<p class="tp-note"><button type="button" class="tp-blank" data-act="start" style="margin: 0;">Repetir el test</button> · <a href="/psicotecnicos-policia-nacional.html">Cómo es el psicotécnico de Policía Nacional</a></p>';
    root.innerHTML = h;
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  root.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b || !root.contains(b)) return;
    if (b.dataset.k !== undefined) return contestar(Number(b.dataset.k));
    var act = b.dataset.act;
    if (act === 'start') { i = 0; resp = []; t0 = Date.now(); pintar(); root.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (act === 'blank') contestar(null);
    else if (act === 'next') {
      if (i < preguntas.length - 1) { i++; pintar(); root.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      else resultado();
    }
  });

  fetch('/data/test-psicotecnico-gratis.json')
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) { preguntas = d.preguntas || []; inicio(); })
    .catch(function () { root.innerHTML = '<p>No se ha podido cargar el test. Recarga la página para intentarlo de nuevo.</p>'; });
})();
