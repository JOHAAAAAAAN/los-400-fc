/* =====================================================================
   LOS 400 FC · Interfaz
   Dibuja la página a partir de js/data.js usando el motor de js/stats.js.
   No necesitas editar este archivo para cargar partidos.
   ===================================================================== */
(function () {
  "use strict";

  const S = window.Stats400;
  const app = document.getElementById("app");
  const $ = (sel, el) => (el || document).querySelector(sel);
  const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reduceMotion = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* ================================================================
     1. DATOS
     ================================================================ */

  // Leemos data.js con cuidado: si tiene un error de tipeo, mostramos un aviso en vez de una página en blanco.
  const D = {};
  try { D.liga = typeof LIGA !== "undefined" ? LIGA : {}; } catch (e) { D.liga = {}; }
  try { D.jug = typeof JUGADORES !== "undefined" ? JUGADORES : null; } catch (e) { D.jug = null; }
  try { D.par = typeof PARTIDOS !== "undefined" ? PARTIDOS : null; } catch (e) { D.par = null; }

  if (!S || !Array.isArray(D.jug) || !Array.isArray(D.par)) {
    fatal();
    return;
  }

  const LIGA_C = Object.assign({ nombre: "Los 400 FC" }, D.liga || {});
  const DB = S.normalizar(LIGA_C, D.jug, D.par);
  const J = DB.jugadores;
  const P = DB.partidos;
  const porId = {};
  J.forEach((j) => { porId[j.id] = j; });

  const hoy = new Date();
  const HOY_MES = S.claveMes(hoy.getFullYear(), hoy.getMonth() + 1);
  const HOY_ORDEN = hoy.getFullYear() * 10000 + (hoy.getMonth() + 1) * 100 + hoy.getDate();
  const temaQuery = (() => {
    try { return new URLSearchParams(location.search).get("tema"); } catch (e) { return null; }
  })();
  const TEMA_ID = S.resolverTema(LIGA_C.tema, temaQuery, hoy);
  const ES_NAVIDAD = TEMA_ID === "navidad";
  const ES_ANIO_NUEVO = TEMA_ID === "anionuevo";
  const ES_FESTIVO = ES_NAVIDAD || ES_ANIO_NUEVO;
  const NAV_INFO = ES_NAVIDAD ? S.infoNavidad(hoy) : null;
  const ANIO_INFO = ES_ANIO_NUEVO ? S.infoAnioNuevo(hoy) : null;

  const GORRO_NAVIDAD_SVG = '<svg class="hat-svg" viewBox="0 0 64 48" aria-hidden="true">' +
    '<path d="M10 36 C12 16 22 4 34 5 C45 6 53 14 55 23 L46 25 C44 19 41 17 38 18 C42 23 45 29 46 36 Z" fill="#dc2626"/>' +
    '<path d="M38 18 C42 23 45 29 46 36 L39 36 C38 29 36 22 33 17 Z" fill="#991b1b" opacity="0.45"/>' +
    '<path d="M7 39 C7 34 12 31 18 32 C23 30 33 30 38 32 C44 31 49 34 49 39 C49 43 44 45 38 43 C32 42 24 42 18 43 C12 45 7 43 7 39 Z" fill="#f8fafc"/>' +
    '<circle cx="55" cy="24" r="6.5" fill="#ffffff"/>' +
    '</svg>';

  // Gorro de fiesta de Año Nuevo: cono con rayas y puntos, pompón arriba y flecos en la base
  const GORRO_FIESTA_SVG = '<svg class="hat-svg" viewBox="0 0 64 56" aria-hidden="true">' +
    '<path d="M32 10 L51 43 Q32 48 13 43 Z" fill="#1d4ed8"/>' +
    '<path d="M25 22 L42 28 L45 33 L22 27 Z" fill="#ffd54f"/>' +
    '<path d="M18 34 L48 40 L50 43 Q32 47 15 43 Z" fill="#ffd54f" opacity="0.92"/>' +
    '<path d="M32 10 L51 43 Q42 46 33 46 Z" fill="#0b1330" opacity="0.24"/>' +
    '<circle cx="31" cy="18" r="2.2" fill="#f8fafc"/>' +
    '<circle cx="29" cy="31" r="2.3" fill="#fb7185"/>' +
    '<circle cx="38" cy="34" r="2" fill="#e2e8f0"/>' +
    '<circle cx="23" cy="38" r="1.9" fill="#c084fc"/>' +
    '<path d="M11 43 Q14.5 50 18 44 Q21.5 51 25 45 Q28.5 52 32 45.5 Q35.5 52 39 45 Q42.5 51 46 44 Q49.5 50 53 43 L51 41 Q32 46 13 41 Z" fill="#fbbf24"/>' +
    '<path d="M13 45 L14 49 M20 46 L20.5 50 M27 47 L27 51 M34 47 L34 51 M41 46 L40.5 50 M48 45 L47 49" stroke="#e2e8f0" stroke-width="1.5" stroke-linecap="round"/>' +
    '<circle cx="32" cy="8.5" r="5.5" fill="#ffd54f"/>' +
    '<circle cx="30" cy="7" r="2" fill="#fef9c3"/>' +
    '<path d="M32 1.5 V4 M26 4 L28 5.5 M38 4 L36 5.5" stroke="#fef9c3" stroke-width="1.6" stroke-linecap="round"/>' +
    '</svg>';

  // Configuración centralizada por temporada (evita repartir condicionales por todo el archivo)
  const TEMAS = {
    normal: {
      id: "normal",
      clase: "",
      themeColor: "#070b09",
      brandIcon: "⚽",
      pieIcon: "⚽",
      liderIcon: "👑",
      gorroSvg: "",
      gorroClase: "",
      sharePrefix: "⚽",
      shareSuffix: "",
      resumenIcon: "✨",
      vacioResumenIcon: "📅",
      premiosTitulo: "",
      canvas: {
        bgTop: "#0c1d15",
        bgBot: "#050807",
        glow1: "rgba(0,230,118,0.20)",
        glow2: null,
        cancha: "rgba(0,230,118,0.07)",
        shadow: "rgba(0,230,118,0.55)",
        acento: "#00e676",
        tituloWrap: (n) => n,
        premiosTitulo: "PREMIOS",
        pieExtra: "",
        deco: null,
      },
    },
    navidad: {
      id: "navidad",
      clase: "navidad",
      themeColor: "#0a1510",
      brandIcon: "🎄",
      pieIcon: "🎄",
      liderIcon: "🎅",
      gorroSvg: GORRO_NAVIDAD_SVG,
      gorroClase: "santa-hat",
      sharePrefix: "🎄⚽",
      shareSuffix: " 🎅",
      resumenIcon: "✨🎄",
      vacioResumenIcon: "🎄",
      premiosTitulo: "🎄 Premios navideños",
      canvas: {
        bgTop: "#0d2218",
        bgBot: "#050807",
        glow1: "rgba(239,68,68,0.18)",
        glow2: "rgba(255,213,79,0.12)",
        cancha: "rgba(255,213,79,0.08)",
        shadow: "rgba(255,213,79,0.5)",
        acento: "#ffd54f",
        tituloWrap: (n) => `🎄 ${n} 🎄`,
        premiosTitulo: "🎄 PREMIOS",
        pieExtra: "  ·  🎄 ¡Felices fiestas!",
        deco: "navidad",
      },
    },
    anionuevo: {
      id: "anionuevo",
      clase: "anionuevo",
      themeColor: "#070b18",
      brandIcon: "🥂",
      pieIcon: "🥂",
      liderIcon: "🥳",
      gorroSvg: GORRO_FIESTA_SVG,
      gorroClase: "party-hat",
      sharePrefix: "🥂⚽",
      shareSuffix: " 🥳",
      resumenIcon: "🎆✨",
      vacioResumenIcon: "🎆",
      premiosTitulo: "🥂 Premios de fin de año",
      canvas: {
        bgTop: "#0b1330",
        bgBot: "#050712",
        glow1: "rgba(255,213,79,0.18)",
        glow2: "rgba(96,165,250,0.15)",
        cancha: "rgba(255,213,79,0.08)",
        shadow: "rgba(255,213,79,0.55)",
        acento: "#ffd54f",
        tituloWrap: (n) => `✨ ${n} ✨`,
        premiosTitulo: "🥂 PREMIOS",
        pieExtra: `  ·  🥂 ¡Feliz ${ANIO_INFO ? ANIO_INFO.anioNuevo : hoy.getFullYear() + 1}!`,
        deco: "anionuevo",
      },
    },
  };
  const TEMA = TEMAS[TEMA_ID] || TEMAS.normal;
  const IC_LIDER = TEMA.liderIcon;
  const gorroHTML = () => (TEMA.gorroSvg ? `<span class="leader-hat ${TEMA.gorroClase}" aria-hidden="true">${TEMA.gorroSvg}</span>` : "");
  P.forEach((p) => {
    if (p.fecha.orden > HOY_ORDEN) DB.avisos.push(`Partido #${p.idx + 1} tiene fecha futura (${p.fecha.larga}). ¿Error de tipeo?`);
  });
  const MESES = S.listaMeses(DB.inicio, P, HOY_MES);
  const GLOBAL = S.tabla(J, P);
  const GLOBAL_ID = {};
  GLOBAL.forEach((f) => { GLOBAL_ID[f.id] = f; });
  const RACHA_ACTUAL = {};
  GLOBAL.forEach((f) => { RACHA_ACTUAL[f.id] = f.racha; });
  const CAMPEONES = S.campeonesMes(J, P, HOY_MES);
  const FIGURAS = S.figuras(J, P);
  const TITULOS = {};
  CAMPEONES.forEach((c) => c.ids.forEach((id) => { TITULOS[id] = (TITULOS[id] || 0) + 1; }));

  /* ================================================================
     2. FORMATO Y PIEZAS
     ================================================================ */

  const pct = (n) => (n == null ? "—" : Math.round(n) + "%");
  const num = (n, dec) => (n == null ? "—" : Number(n).toLocaleString("es-CL", { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 }));
  const dec2 = (n) => (n == null ? "—" : Number(n).toLocaleString("es-CL", { maximumFractionDigits: 2 }));
  const plural = (n, s, p) => `${n} ${n === 1 ? s : (p || s + "s")}`;
  const nombre = (id) => (porId[id] ? porId[id].nombre : id);
  const urlJugador = (id) => "#/jugador/" + encodeURIComponent(id);
  const partidosDe = (scope) => (scope === "temporada" ? P : P.filter((p) => p.fecha.mes === scope));
  const R_TXT = { V: "Victoria", E: "Empate", D: "Derrota" };
  // Sin partidos en este periodo: ¿nunca jugó o solo no jugó este mes?
  const sinPartidos = (id) => (GLOBAL_ID[id] && GLOBAL_ID[id].pj ? "No jugó este mes" : "Por debutar");

  // Color según el rendimiento
  function colorRend(n) {
    if (n == null) return "#33403a";
    const r = Math.round(n);
    return r > 90 ? "#00e676" : r >= 70 ? "#2979ff" : r >= 60 ? "#ffea00" : r >= 50 ? "#ff9100" : "#ff1744";
  }

  const ICONOS = {
    share: '<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.4M8.3 13.2l7.4 4.4"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    github: '<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
  };
  const icon = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n]}</svg>`;

  function iniciales(n) {
    const t = String(n || "?").trim();
    return t.slice(0, 2).toUpperCase();
  }

  function avatar(id, size, extra) {
    const j = porId[id] || { id, nombre: id, foto: "", color: "#8a9a91" };
    const s = size || 40;
    const st = `--c:${esc(j.color)};--s:${s}px`;
    const ini = esc(iniciales(j.nombre));
    if (!j.foto) return `<span class="av av-ini ${extra || ""}" style="${st}" aria-hidden="true">${ini}</span>`;
    return `<img class="av ${extra || ""}" style="${st}" src="${esc(j.foto)}" alt="" width="${s}" height="${s}" loading="lazy" decoding="async" data-ini="${ini}">`;
  }

  const pill = (rend) => `<span class="pill" style="--pc:${colorRend(rend)}">${pct(rend)}</span>`;

  function forma(arr, n) {
    n = n || 5;
    const out = [];
    for (let i = 0; i < n - arr.length; i++) out.push('<i class="fr fr-x"></i>');
    arr.forEach((r) => out.push(`<i class="fr fr-${r}" title="${R_TXT[r]}">${r}</i>`));
    const label = arr.length ? "Últimos resultados: " + arr.map((r) => R_TXT[r]).join(", ") : "Sin partidos";
    return `<span class="forma" role="img" aria-label="${label}">${out.join("")}</span>`;
  }

  function racha(r) {
    if (!r) return '<span class="dim">—</span>';
    const e = r.tipo === "V" ? "🔥" : "❄️";
    const txt = r.tipo === "V"
      ? plural(r.n, "victoria seguida", "victorias seguidas")
      : plural(r.n, "derrota seguida", "derrotas seguidas");
    const vis = r.n <= 4 ? e.repeat(r.n) : `${e}<b>×${r.n}</b>`;
    return `<span class="racha racha-${r.tipo}" title="${txt} (los empates no cortan la racha)" aria-label="${txt}">${vis}</span>`;
  }

  function movBadge(m) {
    if (m === undefined || m === 0) return "";
    if (m === "nuevo") return '<span class="mov mov-new" title="Entró a la tabla en el último partido">NEW</span>';
    if (m > 0) return `<span class="mov mov-up" title="Subió ${plural(m, "puesto")} en el último partido">▲${m}</span>`;
    return `<span class="mov mov-down" title="Bajó ${plural(-m, "puesto")} en el último partido">▼${-m}</span>`;
  }

  function titulos(id, grande) {
    const n = TITULOS[id];
    if (!n) return "";
    const meses = CAMPEONES.filter((c) => c.ids.includes(id)).map((c) => S.nombreMes(c.mes)).join(", ");
    return `<span class="tit ${grande ? "tit-l" : ""}" title="Campeón de: ${esc(meses)}">🏆${n > 1 ? "×" + n : ""}${grande ? ` <span>${plural(n, "título", "títulos")} del mes</span>` : ""}</span>`;
  }

  function vacio(emoji, titulo, texto) {
    return `<div class="empty"><span class="empty-ic" aria-hidden="true">${emoji}</span><h3>${esc(titulo)}</h3>${texto ? `<p>${texto}</p>` : ""}</div>`;
  }

  function chips(actual, base, labelTodos, hrefTodos) {
    const items = [{ k: "temporada", label: labelTodos, href: hrefTodos, n: P.length }].concat(
      MESES.slice().reverse().map((k) => ({ k, label: S.nombreMes(k), href: base + k, n: partidosDe(k).length })));
    return `<nav class="chips" aria-label="Periodo">${items.map((it) => {
      const on = it.k === actual;
      return `<a class="chip${on ? " on" : ""}" href="${it.href}"${on ? ' aria-current="page"' : ""}>${esc(it.label)}<span class="chip-n">${it.n}</span></a>`;
    }).join("")}</nav>`;
  }

  /* ================================================================
     3. VISTA: TABLA (temporada o mes)
     ================================================================ */

  function vistaTabla(scope) {
    const ps = partidosDe(scope);
    const filas = S.tabla(J, ps);
    const mov = S.movimientos(J, ps);
    const esActual = scope === "temporada" || scope === HOY_MES;
    const goles = ps.reduce((a, p) => a + Object.keys(p.res).reduce((b, k) => b + p.res[k].g, 0), 0);
    const ult = ps[ps.length - 1];
    const titulo = scope === "temporada" ? "Tabla de la temporada" : S.nombreMes(scope);
    const eyebrow = scope === "temporada"
      ? `${LIGA_C.nombre}${DB.inicio ? " · desde " + S.nombreMes(DB.inicio).toLowerCase() : ""}`
      : `${LIGA_C.nombre} · tabla del mes${scope === HOY_MES ? " (en juego)" : ""}`;

    const hero = `
      <section class="hero">
        <div class="hero-txt">
          <p class="eyebrow">${esc(eyebrow)}</p>
          <h1>${esc(titulo)}</h1>
        </div>
        ${ps.length ? `<div class="hero-act">
          <button class="btn" type="button" data-action="share" data-scope="${scope}">${icon("share")}<span>Compartir</span></button>
          <button class="btn btn-ghost" type="button" data-action="image" data-scope="${scope}">${icon("image")}<span>Imagen</span></button>
        </div>` : ""}
        <div class="kpis">
          ${kpi(ps.length, "Partidos")}
          ${kpi(goles, "Goles")}
          ${kpi(ps.length ? goles / ps.length : null, "Goles por partido", 1)}
          <div class="kpi"><span class="kpi-v kpi-txt">${ult ? esc(ult.fecha.corta) : "—"}</span><span class="kpi-l">Último partido</span></div>
        </div>
      </section>`;

    if (!ps.length) {
      return chips(scope, "#/mes/", "Temporada", "#/temporada") +
        bannerTemporadaHTML() + hero +
        vacio("📅", scope === HOY_MES ? "Todavía no hay partidos este mes" : "No hubo partidos este mes",
          'Cuando jueguen, agrégalo en <code>js/data.js</code>.');
    }

    const rachaCol = esActual ? "Racha actual" : null;
    return chips(scope, "#/mes/", "Temporada", "#/temporada") +
      bannerTemporadaHTML() + hero +
      ultimoStrip(ps, scope) +
      podio(filas) +
      tablaHTML(filas, mov, rachaCol) +
      `<div class="grid2">${premiosHTML(filas, esActual ? RACHA_ACTUAL : null, !esActual)}${evolucionHTML(ps, scope)}</div>` +
      premiosTemporadaHTML(ps, filas, esActual ? RACHA_ACTUAL : null, scope) +
      ultimosHTML(ps, scope) +
      (scope === "temporada" ? `<div class="grid2">${recordsHTML()}${palmaresHTML()}</div>` : "");
  }

  function anioResumenPorDefecto() {
    const anios = Array.from(new Set(P.map((p) => p.fecha.y))).sort((a, b) => b - a);
    const pref = NAV_INFO ? NAV_INFO.anioResumen : ANIO_INFO ? ANIO_INFO.anioResumen : hoy.getFullYear();
    return anios.includes(pref) ? pref : (anios[0] || pref);
  }

  function bannerTemporadaHTML() {
    if (ES_NAVIDAD) return bannerNavidadHTML();
    if (ES_ANIO_NUEVO) return bannerAnioNuevoHTML();
    return "";
  }

  function bannerNavidadHTML() {
    if (!NAV_INFO) return "";
    const anio = anioResumenPorDefecto();
    return `<section class="nav-banner" aria-label="Saludo navideño">
      <div class="nav-banner-txt">
        <span class="nav-banner-ic" aria-hidden="true">${NAV_INFO.icono}</span>
        <div>
          <p class="nav-banner-t">${esc(NAV_INFO.titulo)}</p>
          <p class="nav-banner-s">${esc(NAV_INFO.texto)}</p>
        </div>
      </div>
      <a class="nav-cta" href="#/resumen">✨ Resumen ${anio} ${icon("right")}</a>
    </section>`;
  }

  function bannerAnioNuevoHTML() {
    const info = S.infoAnioNuevo(new Date());
    const anio = anioResumenPorDefecto();
    const pad2 = (n) => String(n).padStart(2, "0");
    const c = !info.enCelebracion && info.objetivoMs ? S.cuentaRegresiva(info.objetivoMs, new Date()) : null;
    const yaEs = info.enCelebracion || (c && c.listo);
    const cuerpo = yaEs
      ? `<p class="nav-banner-s">${esc(info.textoFeliz)}</p>`
      : `<div class="ny-cd" data-countdown="${info.objetivoMs}" data-anio="${info.anioNuevo}">
          <div class="ny-cd-u"><b data-cd="d">${c.dias}</b><span>Días</span></div>
          <div class="ny-cd-u"><b data-cd="h">${pad2(c.horas)}</b><span>Hrs</span></div>
          <div class="ny-cd-u"><b data-cd="m">${pad2(c.minutos)}</b><span>Min</span></div>
          <div class="ny-cd-u"><b data-cd="s">${pad2(c.segundos)}</b><span>Seg</span></div>
        </div>`;
    return `<section class="nav-banner ny-banner" aria-label="Año Nuevo">
      <div class="nav-banner-txt ny-banner-main">
        <span class="nav-banner-ic" data-ny-ic aria-hidden="true">${yaEs ? "🥂" : info.icono}</span>
        <div class="ny-banner-body">
          <p class="nav-banner-t" data-ny-t>${esc(yaEs ? info.saludo : info.titulo)}</p>
          ${cuerpo}
        </div>
      </div>
      <div class="ny-actions">
        <a class="nav-cta" href="#/resumen">✨ Resumen ${anio} ${icon("right")}</a>
        <button class="btn btn-ny" type="button" data-action="fuegos">🎉 Lanzar fuegos</button>
      </div>
    </section>`;
  }

  function premiosTemporadaHTML(ps, filas, rachas, scopeLabel) {
    if (ES_NAVIDAD) return premiosNavidadHTML(ps, filas, rachas, scopeLabel);
    if (ES_ANIO_NUEVO) return premiosAnioNuevoHTML(ps, filas, rachas, scopeLabel);
    return "";
  }

  function premiosNavidadHTML(ps, filas, rachas, scopeLabel) {
    const lista = S.premiosNavidad(J, ps, filas, rachas);
    if (!lista.length) return "";
    const desc = (p) => ({
      regalo: "El #1 se lleva el mejor regalo",
      carbon: p.motivo === "racha" ? "Racha de derrotas" : "Peor % del periodo",
      reno: "No se pierde una pichanga",
      mono: "Pólvora mojada frente al arco",
      estrella: "El que más brilló en la cancha",
    }[p.id] || "");
    const valor = (p) => ({
      regalo: pct(p.valor),
      carbon: p.motivo === "racha" ? p.valor + " seguidas" : pct(p.valor),
      reno: plural(p.valor, "pichanga"),
      mono: plural(p.valor, "gol", "goles"),
      estrella: plural(p.valor, "vez", "veces"),
    }[p.id] || "");
    const sub = scopeLabel === "temporada" ? "Temporada"
      : /^\d{4}-\d{2}$/.test(scopeLabel) ? S.nombreMes(scopeLabel)
      : scopeLabel;
    return `<section class="card awards nav-awards">
      <header class="card-h"><h2>${TEMAS.navidad.premiosTitulo}</h2><span class="card-hint">${esc(sub)}</span></header>
      <ul class="aw-list nav-aw-list">${lista.map((p, i) => `
        <li class="aw aw-nav aw-${p.id}" style="--i:${i}">
          <span class="aw-ic" aria-hidden="true">${p.icono}</span>
          <div class="aw-body"><span class="aw-t">${p.titulo}</span><span class="aw-d">${desc(p)}</span></div>
          <div class="aw-who">
            <span class="aw-people">${p.ids.map((id) => `<a href="${urlJugador(id)}" class="aw-p">${avatar(id, 28)}<span>${esc(nombre(id))}</span></a>`).join("")}</span>
            <span class="aw-v">${valor(p)}</span>
          </div>
        </li>`).join("")}</ul>
    </section>`;
  }

  function premiosAnioNuevoHTML(ps, filas, rachas, scopeLabel) {
    const lista = S.premiosAnioNuevo(J, ps, filas, rachas);
    if (!lista.length) return "";
    const desc = (p) => ({
      brindis: "El #1 levanta la copa de espumante",
      uvas: "Pide un deseo en cada pichanga que anota",
      lentejas: "Abundancia pura frente al arco",
      maleta: "Listo pa' viajar a cualquier cancha",
      amarillo: p.motivo === "racha" ? "Necesita suerte urgente (racha de derrotas)" : "Pa' dar vuelta el año con mejor suerte",
      cotillon: "El que más brilló en la cancha",
    }[p.id] || "");
    const valor = (p) => ({
      brindis: pct(p.valor),
      uvas: plural(p.valor, "PJ con gol", "PJ con gol"),
      lentejas: dec2(p.valor) + " por PJ",
      maleta: plural(p.valor, "pichanga"),
      amarillo: p.motivo === "racha" ? p.valor + " seguidas" : pct(p.valor),
      cotillon: plural(p.valor, "vez", "veces"),
    }[p.id] || "");
    const sub = scopeLabel === "temporada" ? "Temporada"
      : /^\d{4}-\d{2}$/.test(scopeLabel) ? S.nombreMes(scopeLabel)
      : scopeLabel;
    return `<section class="card awards nav-awards ny-awards">
      <header class="card-h"><h2>${TEMAS.anionuevo.premiosTitulo}</h2><span class="card-hint">${esc(sub)}</span></header>
      <ul class="aw-list nav-aw-list">${lista.map((p, i) => `
        <li class="aw aw-nav aw-${p.id}" style="--i:${i}">
          <span class="aw-ic" aria-hidden="true">${p.icono}</span>
          <div class="aw-body"><span class="aw-t">${esc(p.titulo)}</span><span class="aw-d">${esc(desc(p))}</span></div>
          <div class="aw-who">
            <span class="aw-people">${p.ids.map((id) => `<a href="${urlJugador(id)}" class="aw-p">${avatar(id, 28)}<span>${esc(nombre(id))}</span></a>`).join("")}</span>
            <span class="aw-v">${valor(p)}</span>
          </div>
        </li>`).join("")}</ul>
    </section>`;
  }

  // Resumen corto del último partido, arriba (solo se ve en celular)
  function ultimoStrip(ps, scope) {
    const p = ps[ps.length - 1];
    const r = S.resumenPartido(p, J);
    const grupo = (k) => (r.grupos[k].length
      ? `<span class="us-g"><i class="fr fr-${k}">${k}</i>${r.grupos[k].map((x) => `${esc(nombre(x.id))}${x.g ? ` <b>${x.g}⚽</b>` : ""}`).join(", ")}</span>`
      : "");
    return `<a class="ult-strip" href="#/partidos${scope === "temporada" ? "" : "/" + scope}">
      <span class="us-h">Último partido · ${esc(p.fecha.corta)} ${icon("right")}</span>
      ${grupo("V")}${grupo("E")}${grupo("D")}
      ${r.figuras.length ? `<span class="us-f">⭐ Figura: ${r.figuras.map((id) => esc(nombre(id))).join(" y ")}</span>` : ""}
    </a>`;
  }

  function kpi(v, l, dec) {
    return `<div class="kpi"><span class="kpi-v" data-count="${v == null ? "" : v}" data-dec="${dec || 0}">${num(v, dec)}</span><span class="kpi-l">${l}</span></div>`;
  }

  // 4° lugar: medalla de madera (disco con anillos de tronco y un 4 tallado)
  const MEDALLA_MADERA = '<svg class="medal-wood" viewBox="0 0 40 48" role="img" aria-label="Medalla de madera">' +
    '<path d="M9 0h9l5 17-7 4z" fill="#3b6fd1"/><path d="M31 0h-9l-5 17 7 4z" fill="#d8443f"/>' +
    '<circle cx="20" cy="31" r="16" fill="#5f3a1c"/><circle cx="20" cy="31" r="14.2" fill="#b98248"/>' +
    '<g fill="none" stroke="#8a5a2b" stroke-width="1.1"><circle cx="19.4" cy="31.4" r="11.4"/><circle cx="19" cy="31.8" r="8.4" opacity=".7"/><path d="M31.5 24.5l2-1.6M8.6 38.2l-1.9 1.5M29 42l1.2 1.9"/></g>' +
    '<text x="20" y="37.4" text-anchor="middle" font-family="Barlow, Arial, sans-serif" font-weight="800" font-size="18" fill="#4a2a10">4</text></svg>';

  function podio(filas) {
    const top = filas.filter((f) => f.pos != null).slice(0, 4);
    if (!top.length) return "";
    const medallas = ["🥇", "🥈", "🥉", MEDALLA_MADERA];
    return `<section class="podium n${top.length}" aria-label="Podio">${top.map((f, i) => `
      <a class="pod pod-${i + 1}" href="${urlJugador(f.id)}" style="--c:${esc(f.jugador.color)}">
        <div class="pod-top">
          ${f.pos === 1 ? (TEMA.gorroSvg ? gorroHTML() : '<span class="crown" aria-hidden="true">👑</span>') : ""}
          ${avatar(f.id, i === 0 ? 116 : 88, "pod-av")}
          <span class="medal"${f.pos === 4 ? ' title="Medalla de madera"' : ' aria-hidden="true"'}>${medallas[f.pos - 1] || ""}</span>
        </div>
        <div class="pod-name">${esc(f.jugador.nombre)}</div>
        <div class="pod-stat">${pill(f.rend)}<span class="pod-pts">${f.pts}/${f.ptsMax} pts</span></div>
        <div class="pod-meta">${f.v}V · ${f.e}E · ${f.d}D · ${f.goles} ⚽</div>
        <div class="pod-base" aria-hidden="true"><span>${f.pos}</span></div>
      </a>`).join("")}</section>`;
  }

  function tablaHTML(filas, mov, rachaCol) {
    const filasT = filas.map((f, i) => {
      const j = f.jugador;
      const idle = !f.pj;
      const r = RACHA_ACTUAL[f.id];
      return `<tr class="${f.pos === 1 ? "first" : ""}${idle ? " idle" : ""}" style="--i:${i}">
        <td class="c-rk"><span class="rk">${f.pos == null ? "–" : f.pos}</span>${movBadge(mov[f.id])}</td>
        <td class="c-pl"><a class="pl" href="${urlJugador(f.id)}">${avatar(f.id, 40)}<span class="pl-n">${esc(j.nombre)}</span>${f.pos === 1 ? `<span class="crown-s" title="Líder">${IC_LIDER}</span>` : ""}${titulos(f.id)}</a>${idle ? `<span class="tag">${sinPartidos(f.id)}</span>` : ""}</td>
        <td class="c-rend">${idle ? '<span class="dim">—</span>' : `<div class="rend">${pill(f.rend)}<span class="rend-pts">${f.pts}/${f.ptsMax} pts</span></div><div class="bar"><i style="--w:${Math.round(f.rend)}%;--pc:${colorRend(f.rend)}"></i></div>`}</td>
        <td>${f.pj}</td>
        <td class="c-v">${f.v}</td>
        <td class="c-e">${f.e}</td>
        <td class="c-d">${f.d}</td>
        <td class="c-g">${f.goles}</td>
        <td class="dim">${idle ? "—" : dec2(f.gpp)}</td>
        <td>${idle ? '<span class="dim">—</span>' : forma(f.forma)}</td>
        ${rachaCol ? `<td>${idle ? '<span class="dim">—</span>' : racha(r)}</td>` : ""}
      </tr>`;
    }).join("");

    const filasM = filas.map((f, i) => {
      const idle = !f.pj;
      return `<li class="stm${f.pos === 1 ? " first" : ""}${idle ? " idle" : ""}" style="--i:${i}">
        <a class="stm-a" href="${urlJugador(f.id)}">
          <span class="stm-rk"><span class="rk">${f.pos == null ? "–" : f.pos}</span>${movBadge(mov[f.id])}</span>
          ${avatar(f.id, 46)}
          <span class="stm-main">
            <span class="stm-n">${esc(f.jugador.nombre)}${f.pos === 1 ? ` <span class="crown-s">${IC_LIDER}</span>` : ""}${titulos(f.id)}</span>
            <span class="stm-s">${idle ? sinPartidos(f.id) : `${plural(f.pj, "PJ", "PJ")} · ${f.v}V ${f.e}E ${f.d}D · ${f.goles} ⚽`}</span>
            ${idle ? "" : `<span class="stm-f">${forma(f.forma)}${rachaCol ? racha(RACHA_ACTUAL[f.id]) : ""}</span>`}
          </span>
          <span class="stm-r">${idle ? '<span class="dim">—</span>' : `${pill(f.rend)}<small>${f.pts}/${f.ptsMax} pts</small>`}</span>
        </a>
      </li>`;
    }).join("");

    return `<section class="card">
      <header class="card-h"><h2>Clasificación</h2><span class="card-hint">V = 3 pts · E = 1 · D = 0</span></header>
      <div class="tbl-wrap tbl-desk">
        <table class="standings">
          <thead><tr>
            <th scope="col" class="c-rk">#</th>
            <th scope="col" class="c-pl">Jugador</th>
            <th scope="col" title="Porcentaje de los puntos posibles">% Rend.</th>
            <th scope="col" title="Partidos jugados">PJ</th>
            <th scope="col" title="Victorias">V</th>
            <th scope="col" title="Empates">E</th>
            <th scope="col" title="Derrotas">D</th>
            <th scope="col">Goles</th>
            <th scope="col" title="Goles por partido">G/PJ</th>
            <th scope="col" title="Últimos 5 partidos (el más reciente a la derecha)">Forma</th>
            ${rachaCol ? `<th scope="col" title="Los empates no cortan la racha">${rachaCol}</th>` : ""}
          </tr></thead>
          <tbody>${filasT}</tbody>
        </table>
      </div>
      <ol class="st-m">${filasM}</ol>
      <p class="note">Orden: % de rendimiento → puntos → victorias → goles. Quien no ha jugado queda al final.</p>
    </section>`;
  }

  const PREMIO_TXT = {
    lider: ["Mejor % de rendimiento", (v) => pct(v)],
    pichichi: ["Máximo goleador", (v) => plural(v, "gol", "goles")],
    efectivo: ["Más goles por partido", (v) => dec2(v) + " por PJ"],
    fuego: ["Racha de victorias activa", (v) => v + " seguidas"],
    invicto: ["No conoce la derrota", (v) => v + " PJ sin perder"],
    infaltable: ["El que más partidos jugó", (v) => plural(v, "partido")],
    frio: ["Racha de derrotas activa", (v) => v + " seguidas"],
  };

  function premiosHTML(filas, rachas, cerrado) {
    const lista = S.premios(filas, rachas);
    const desc = (id) => (cerrado && id === "fuego" ? "Racha de victorias al cierre del mes"
      : cerrado && id === "frio" ? "Racha de derrotas al cierre del mes" : PREMIO_TXT[id][0]);
    if (!lista.length) return "";
    return `<section class="card awards">
      <header class="card-h"><h2>Premios</h2></header>
      <ul class="aw-list">${lista.map((p, i) => `
        <li class="aw aw-${p.id}" style="--i:${i}">
          <span class="aw-ic" aria-hidden="true">${p.icono}</span>
          <div class="aw-body"><span class="aw-t">${p.titulo}</span><span class="aw-d">${desc(p.id)}</span></div>
          <div class="aw-who">
            <span class="aw-people">${p.ids.map((id) => `<a href="${urlJugador(id)}" class="aw-p">${avatar(id, 28)}<span>${esc(nombre(id))}</span></a>`).join("")}</span>
            <span class="aw-v">${PREMIO_TXT[p.id][1](p.valor)}</span>
          </div>
        </li>`).join("")}</ul>
    </section>`;
  }

  function evolucionHTML(ps, scope) {
    if (!ps.length) return "";
    const jug = J.filter((j) => ps.some((p) => p.res[j.id]));
    return `<section class="card chart-card" data-scope="${scope}">
      <header class="card-h"><h2>Evolución</h2>
        <div class="seg" role="group" aria-label="Qué mostrar">
          <button type="button" class="seg-b on" data-action="chart-mode" data-mode="rend" aria-pressed="true">% Rend.</button>
          <button type="button" class="seg-b" data-action="chart-mode" data-mode="pts" aria-pressed="false">Puntos</button>
        </div>
      </header>
      <div class="chart" data-mode="rend"></div>
      <ul class="legend">${jug.map((j) => `<li style="--c:${esc(j.color)}"><i></i>${esc(j.nombre)}</li>`).join("")}</ul>
    </section>`;
  }

  function ultimosHTML(ps, scope) {
    const last = ps.slice(-3).reverse();
    return `<section class="card">
      <header class="card-h"><h2>Últimos partidos</h2><a class="link" href="#/partidos${scope === "temporada" ? "" : "/" + scope}">Ver todos ${icon("right")}</a></header>
      <div class="matches">${last.map(matchCard).join("")}</div>
    </section>`;
  }

  function recordsHTML() {
    const lista = S.records(J, P);
    if (!lista.length) return "";
    const valor = (r) => ({
      golesPartido: plural(r.valor, "gol", "goles"),
      partidoGoles: plural(r.valor, "gol", "goles"),
      rachaV: r.valor + " seguidas",
      rachaD: r.valor + " seguidas",
      figura: plural(r.valor, "vez", "veces"),
      hat: plural(r.valor, "hat-trick"),
    }[r.id]);
    const quien = (r) => {
      if (r.id === "partidoGoles") return `<a class="aw-p" href="#/partidos/${r.partido.fecha.mes}">Partido ${r.partido.num}</a>`;
      if (r.ids.length > 3) return `<span class="aw-p">${r.ids.length} jugadores</span>`;
      return r.ids.map((id) => `<a href="${urlJugador(id)}" class="aw-p">${avatar(id, 28)}<span>${esc(nombre(id))}</span></a>`).join("");
    };
    const detalle = (r) => (r.partido && r.id === "golesPartido" ? `Partido ${r.partido.num} · ${esc(r.partido.fecha.corta)}`
      : r.id === "partidoGoles" ? esc(r.partido.fecha.larga) : "En la temporada");
    return `<section class="card awards">
      <header class="card-h"><h2>📜 Récords del club</h2></header>
      <ul class="aw-list">${lista.map((r, i) => `
        <li class="aw aw-rec" style="--i:${i}">
          <span class="aw-ic" aria-hidden="true">${r.icono}</span>
          <div class="aw-body"><span class="aw-t">${r.titulo}</span><span class="aw-d">${detalle(r)}</span></div>
          <div class="aw-who"><span class="aw-people">${quien(r)}</span><span class="aw-v">${valor(r)}</span></div>
        </li>`).join("")}</ul>
    </section>`;
  }

  function palmaresHTML() {
    const body = CAMPEONES.length
      ? `<ul class="palm">${CAMPEONES.slice().reverse().map((c) => `
          <li><span class="palm-m">${esc(S.nombreMes(c.mes))}</span>
            <span class="palm-w">${c.ids.map((id) => `<a href="${urlJugador(id)}">${avatar(id, 30)}<b>${esc(nombre(id))}</b></a>`).join("")}</span>
            <span class="palm-v">${pct(c.filas[0].rend)}</span></li>`).join("")}</ul>`
      : `<p class="muted">El primer campeón del mes se corona cuando termine ${esc(S.nombreMes(MESES[0] || HOY_MES).toLowerCase())}. 🏆</p>`;
    return `<section class="card"><header class="card-h"><h2>🏆 Campeones del mes</h2></header>${body}</section>`;
  }

  /* ================================================================
     4. TARJETA DE PARTIDO + VISTA PARTIDOS
     ================================================================ */

  function matchCard(p) {
    const r = S.resumenPartido(p, J);
    const g = r.grupos;
    const titulos = { V: ["Ganó", "Ganaron"], E: ["Empató", "Empataron"], D: ["Perdió", "Perdieron"] };
    const lado = (k) => {
      if (!g[k].length) return "";
      const t = titulos[k][g[k].length === 1 ? 0 : 1];
      return `<div class="side side-${k}"><h4><i class="fr fr-${k}">${k}</i>${t}</h4><ul>${g[k].map((x) => `
        <li><a href="${urlJugador(x.id)}">${avatar(x.id, 30)}<span>${esc(nombre(x.id))}</span></a>
          ${r.figuras.includes(x.id) ? '<span class="star" title="Figura del partido">⭐</span>' : ""}
          <span class="gl${x.g ? "" : " gl-0"}" title="${plural(x.g, "gol", "goles")}">${x.g} ⚽</span></li>`).join("")}</ul></div>`;
    };
    return `<article class="match">
      <header class="match-h"><span class="match-n">Partido ${p.num}</span><time datetime="${p.fecha.iso}">${esc(p.fecha.larga)}</time></header>
      ${p.nota ? `<p class="match-note">📝 ${esc(p.nota)}</p>` : ""}
      <div class="match-b">${lado("V")}${lado("E")}${lado("D")}</div>
      <footer class="match-f"><span>${plural(r.goles, "gol", "goles")} del grupo</span>${r.figuras.length ? `<span>⭐ Figura: ${r.figuras.map((id) => esc(nombre(id))).join(" y ")}</span>` : ""}</footer>
    </article>`;
  }

  function vistaPartidos(scope) {
    const ps = partidosDe(scope).slice().reverse();
    const goles = ps.reduce((a, p) => a + Object.keys(p.res).reduce((b, k) => b + p.res[k].g, 0), 0);
    return chips(scope, "#/partidos/", "Todos", "#/partidos") + `
      <section class="page-h">
        <p class="eyebrow">${esc(LIGA_C.nombre)}</p>
        <h1>Partidos${scope !== "temporada" ? ` <span class="h-sub">· ${esc(S.nombreMes(scope))}</span>` : ""}</h1>
        <p class="sub">${plural(ps.length, "partido")} · ${plural(goles, "gol", "goles")}</p>
      </section>` +
      (ps.length
        ? `<div class="matches matches-grid">${ps.map(matchCard).join("")}</div>`
        : vacio("📭", "No hay partidos en este periodo", "Se agregan en <code>js/data.js</code>."));
  }

  /* ================================================================
     5. VISTA: PLANTEL Y PERFIL
     ================================================================ */

  function vistaPlantel() {
    return `<section class="page-h">
        <p class="eyebrow">${esc(LIGA_C.nombre)} · temporada</p>
        <h1>Plantel</h1>
        <p class="sub">${plural(J.length, "jugador", "jugadores")} · toca uno para ver su ficha</p>
      </section>
      <div class="squad">${GLOBAL.map((f, i) => `
        <a class="pc" href="${urlJugador(f.id)}" style="--c:${esc(f.jugador.color)};--i:${i}">
          <div class="pc-top">${avatar(f.id, 96)}<span class="pc-rk">${f.pos ? "#" + f.pos : "Nuevo"}</span></div>
          <h3>${esc(f.jugador.nombre)}${f.pos === 1 ? " " + IC_LIDER : ""} ${titulos(f.id)}</h3>
          <div class="pc-stats">
            <div><b>${pct(f.rend)}</b><span>Rend.</span></div>
            <div><b>${f.pj}</b><span>PJ</span></div>
            <div><b>${f.goles}</b><span>Goles</span></div>
          </div>
          ${f.pj ? forma(f.forma) : '<span class="tag">Por debutar</span>'}
        </a>`).join("")}</div>`;
  }

  function vistaJugador(id) {
    const j = porId[id];
    if (!j) return noEncontrado();
    const f = GLOBAL_ID[id];
    const ranked = GLOBAL.filter((x) => x.pos != null).length;
    const idx = J.indexOf(j);
    const prev = J[(idx - 1 + J.length) % J.length];
    const next = J[(idx + 1) % J.length];
    const tile = (v, l, extra) => `<div class="tile"><span class="tile-v">${v}</span><span class="tile-l">${l}</span>${extra ? `<span class="tile-x">${extra}</span>` : ""}</div>`;

    const cabecera = `
      <a class="back" href="#/jugadores">${icon("left")} Plantel</a>
      <section class="profile" style="--c:${esc(j.color)}">
        <div class="pf-av${TEMA.gorroSvg && f.pos === 1 ? " has-hat" : ""}">${avatar(id, 132)}${TEMA.gorroSvg && f.pos === 1 ? gorroHTML() : ""}</div>
        <div class="pf-info">
          <p class="eyebrow">${f.pos ? `#${f.pos} de ${ranked} en la temporada` : "Todavía no debuta"}</p>
          <h1>${esc(j.nombre)}${f.pos === 1 ? ` <span class="h-crown" title="Líder">${IC_LIDER}</span>` : ""}</h1>
          <div class="pf-badges">${titulos(id, true)}${f.racha ? racha(f.racha) : ""}</div>
          ${f.pj ? `<div class="pf-forma"><span class="muted">Forma</span>${forma(f.hist.slice(-10).map((h) => h.r), Math.min(10, Math.max(5, f.pj)))}</div>` : ""}
        </div>
        <div class="pf-gauge">${gauge(f.rend)}</div>
      </section>`;

    if (!f.pj) {
      return cabecera + vacio("🥾", `${j.nombre} todavía no juega esta temporada`, "Apenas juegue su primer partido aparecen acá sus estadísticas.") + navJugadores(prev, next);
    }

    const otros = J.filter((o) => o.id !== id);
    return cabecera + `
      <section class="tiles">
        ${tile(f.pj, "Partidos")}
        ${tile(`${f.v}<small>-</small>${f.e}<small>-</small>${f.d}`, "V - E - D")}
        ${tile(`${f.pts}<small>/${f.ptsMax}</small>`, "Puntos")}
        ${tile(pct(f.win), "Victorias")}
        ${tile(f.goles, "Goles")}
        ${tile(dec2(f.gpp), "Goles por partido")}
        ${tile(f.mejorV ? "🔥 " + f.mejorV : "—", "Mejor racha")}
        ${tile(f.peorD ? "❄️ " + f.peorD : "—", "Peor racha")}
        ${tile(`${f.conGol}<small>/${f.pj}</small>`, "Partidos con gol")}
        ${tile(f.maxGol, "Máx. goles en un partido")}
        ${tile(f.hat, "Hat-tricks", "3 o más goles")}
        ${tile(FIGURAS[id] || 0, "Veces figura ⭐", "Máximo goleador del partido")}
      </section>
      <div class="grid2">
        <section class="card"><header class="card-h"><h2>Goles por partido</h2></header>${barrasGoles(f.hist)}</section>
        <section class="card"><header class="card-h"><h2>Química y duelos</h2></header>${duelosHTML(id, otros)}</section>
      </div>
      ${porMesHTML(id)}
      <section class="card"><header class="card-h"><h2>Sus partidos</h2></header>
        <ul class="hist">${f.hist.slice().reverse().map((h) => `
          <li><i class="fr fr-${h.r}" title="${R_TXT[h.r]}">${h.r}</i>
            <a class="hist-f" href="#/partidos/${h.p.fecha.mes}">Partido ${h.p.num} · ${esc(h.p.fecha.larga)}</a>
            <span class="gl${h.g ? "" : " gl-0"}">${h.g} ⚽</span></li>`).join("")}</ul>
      </section>` + navJugadores(prev, next);
  }

  function navJugadores(prev, next) {
    if (J.length < 2) return "";
    return `<nav class="pf-nav" aria-label="Otros jugadores">
      <a href="${urlJugador(prev.id)}">${icon("left")}${avatar(prev.id, 28)}<span>${esc(prev.nombre)}</span></a>
      <a href="${urlJugador(next.id)}"><span>${esc(next.nombre)}</span>${avatar(next.id, 28)}${icon("right")}</a>
    </nav>`;
  }

  function gauge(rend) {
    const r = 52, c = 2 * Math.PI * r, v = rend == null ? 0 : rend;
    return `<svg class="gauge" viewBox="0 0 120 120" role="img" aria-label="Rendimiento ${pct(rend)}">
      <circle cx="60" cy="60" r="${r}" class="g-track"/>
      <circle cx="60" cy="60" r="${r}" class="g-val" style="--pc:${colorRend(rend)};--len:${c.toFixed(2)};--off:${(c * (1 - v / 100)).toFixed(2)}" transform="rotate(-90 60 60)"/>
      <text x="60" y="62" class="g-num">${pct(rend)}</text>
      <text x="60" y="82" class="g-lbl">RENDIMIENTO</text>
    </svg>`;
  }

  function barrasGoles(hist) {
    const max = Math.max(1, ...hist.map((h) => h.g));
    return `<div class="bars-wrap"><div class="bars" role="img" aria-label="Goles en cada partido">${hist.map((h, i) => `
      <div class="bc" style="--i:${i}" title="Partido ${h.p.num} (${esc(h.p.fecha.corta)}): ${R_TXT[h.r]}, ${plural(h.g, "gol", "goles")}">
        <div class="bc-t" style="--h:${Math.max(3, (h.g / max) * 84)}%"><span class="bc-v">${h.g}</span><i class="bc-b b-${h.r}"></i></div>
        <span class="bc-x">P${h.p.num}</span>
      </div>`).join("")}</div></div>
      <p class="note"><i class="dot b-V"></i>Victoria <i class="dot b-E"></i>Empate <i class="dot b-D"></i>Derrota</p>`;
  }

  function duelosHTML(id, otros) {
    const filas = otros.map((o) => {
      const d = S.duelo(id, o.id, P);
      if (!d.comunes) {
        return `<li class="du"><a href="${urlJugador(o.id)}">${avatar(o.id, 36)}</a><div class="du-b"><span class="du-n">${esc(o.nombre)}</span><span class="du-s muted">Todavía no coinciden en un partido</span></div></li>`;
      }
      const juntos = d.juntos ? `${d.juntosV}G ${d.juntosD}P <em>(${pct((d.juntosV / d.juntos) * 100)})</em>` : "—";
      const contra = d.contraG + d.contraP ? `${d.contraG} – ${d.contraP}` : "—";
      return `<li class="du"><a href="${urlJugador(o.id)}">${avatar(o.id, 36)}</a><div class="du-b">
        <span class="du-n">${esc(o.nombre)} <span class="muted">· ${plural(d.comunes, "partido")} en común</span></span>
        <span class="du-s"><span title="Ambos ganaron o ambos perdieron">🤝 Juntos: ${juntos}</span><span title="Uno ganó y el otro perdió (ganados – perdidos)">⚔️ En contra: ${contra}</span>${d.empates ? `<span>🤷 Empates: ${d.empates}</span>` : ""}</span>
      </div></li>`;
    }).join("");
    return `<ul class="duels">${filas}</ul><p class="note">Se asume que jugaron juntos cuando ambos ganaron o ambos perdieron, y en contra cuando uno ganó y el otro perdió.</p>`;
  }

  function porMesHTML(id) {
    const meses = MESES.filter((k) => partidosDe(k).some((p) => p.res[id]));
    if (meses.length < 1) return "";
    const filas = meses.slice().reverse().map((k) => {
      const t = S.tabla(J, partidosDe(k));
      const f = t.find((x) => x.id === id);
      const campeon = CAMPEONES.some((c) => c.mes === k && c.ids.includes(id));
      return `<tr><th scope="row"><a href="#/mes/${k}">${esc(S.nombreMes(k))}</a></th><td>${f.pos}°${campeon ? " 🏆" : ""}</td><td>${pill(f.rend)}</td><td>${f.pj}</td><td>${f.v}-${f.e}-${f.d}</td><td>${f.goles}</td></tr>`;
    }).join("");
    return `<section class="card"><header class="card-h"><h2>Mes a mes</h2></header>
      <div class="tbl-wrap"><table class="mini"><thead><tr><th scope="col" class="l">Mes</th><th scope="col">Puesto</th><th scope="col">% Rend.</th><th scope="col">PJ</th><th scope="col">V-E-D</th><th scope="col">Goles</th></tr></thead><tbody>${filas}</tbody></table></div>
    </section>`;
  }

  /* ================================================================
     5b. VISTA: RESUMEN DEL AÑO (estilo Wrapped · #/resumen)
     ================================================================ */

  function vistaResumen(anioParam) {
    const anio = anioParam ? +anioParam : anioResumenPorDefecto();
    const res = S.resumenAnio(J, P, anio, HOY_MES);

    const chipsAnio = res.anios.length > 1
      ? `<nav class="chips" aria-label="Año">${res.anios.map((a) => {
          const on = a === anio;
          return `<a class="chip${on ? " on" : ""}" href="#/resumen/${a}"${on ? ' aria-current="page"' : ""}>${a}</a>`;
        }).join("")}</nav>`
      : "";

    const cabecera = `<a class="back" href="#/">${icon("left")} Volver a la tabla</a>${chipsAnio}
      <section class="wr-hero">
        <div class="wr-hero-txt">
          <p class="eyebrow">✨ ${esc(LIGA_C.nombre)} · Wrapped ${anio}</p>
          <h1>Resumen ${anio}</h1>
          <p class="sub">${res.ps.length ? `Un año de pichangas, goles y chamullo en la cancha` : `Aún no hay pichangas registradas en ${anio}`}</p>
        </div>
        ${res.ps.length ? `<div class="hero-act">
          <button class="btn" type="button" data-action="share-resumen" data-anio="${anio}">${icon("share")}<span>Compartir resumen</span></button>
        </div>` : ""}
      </section>`;

    if (!res.ps.length) {
      return cabecera + vacio(TEMA.vacioResumenIcon, `Sin pichangas en ${anio}`, 'Cuando jueguen, agrégalo en <code>js/data.js</code>.');
    }

    const mesTop = res.mesMasActivo ? S.nombreMes(res.mesMasActivo.mes) : "—";
    const extras = [];
    if (res.diaFavorito) extras.push(`📅 Día favorito: <b>${esc(res.diaFavorito.dia)}</b> (${res.diaFavorito.n})`);
    if (res.totalHat) extras.push(`🎩 <b>${plural(res.totalHat, "hat-trick")}</b> en el año`);
    if (res.mejorRacha) extras.push(`🔥 Mejor racha: <b>${res.mejorRacha.n} seguidas</b> (${res.mejorRacha.ids.map((id) => esc(nombre(id))).join(" y ")})`);
    if (res.mejorDupla) extras.push(`🤝 Mejor dupla: <b>${esc(nombre(res.mejorDupla.a))} + ${esc(nombre(res.mejorDupla.b))}</b> (${pct(res.mejorDupla.pct)} en ${res.mejorDupla.juntos} PJ)`);

    const kpisHTML = `<section class="wr-stats">
      <div class="kpis">
        ${kpi(res.totalPartidos, "Pichangas")}
        ${kpi(res.totalGoles, "Goles del grupo")}
        ${kpi(res.gpp, "Goles por pichanga", 1)}
        <div class="kpi"><span class="kpi-v kpi-txt">${esc(mesTop)}</span><span class="kpi-l">Mes más activo</span></div>
      </div>
      ${extras.length ? `<ul class="wr-facts">${extras.map((x) => `<li>${x}</li>`).join("")}</ul>` : ""}
    </section>`;

    const partidoHTML = res.mejorPartido ? `<section class="card wr-best">
      <header class="card-h"><h2>🔥 Partidazo del año</h2><span class="card-hint">${plural(res.mejorPartido.goles, "gol", "goles")} en total</span></header>
      ${matchCard(res.mejorPartido.p)}
    </section>` : "";

    const premiosHTMLTemp = ES_ANIO_NUEVO
      ? premiosAnioNuevoHTML(res.ps, res.filas, null, `Año ${anio}`)
      : premiosNavidadHTML(res.ps, res.filas, null, `Año ${anio}`);

    const tarjetasHTML = `<section class="wr-sec">
      <header class="wr-sec-h"><h2>Uno por uno en ${anio}</h2><span class="card-hint">Toca una tarjeta para ver su ficha</span></header>
      <div class="wr-grid">${res.tarjetas.map((t, i) => {
        const f = t.fila, j = f.jugador;
        const mejor = t.mejorDia && t.mejorDia.g > 0
          ? `<span>⚡ Mejor día: <b>${plural(t.mejorDia.g, "gol", "goles")}</b> (${esc(t.mejorDia.p.fecha.corta)})</span>`
          : "";
        const socio = t.socio
          ? `<span>🤝 Mejor socio: <b>${esc(nombre(t.socio.id))}</b> (${pct(t.socio.pct)})</span>`
          : "";
        return `<a class="wr-card${f.pos === 1 ? " wr-first" : ""}" href="${urlJugador(f.id)}" style="--c:${esc(j.color)};--i:${i}">
          <div class="wr-top">
            ${TEMA.gorroSvg && f.pos === 1 ? `<span class="av-hat">${avatar(f.id, 64)}${gorroHTML()}</span>` : avatar(f.id, 64)}
            <div class="wr-who">
              <span class="wr-rk">${f.pos ? `#${f.pos} del año` : "Sin debutar"}${f.pos === 1 ? " " + IC_LIDER : ""}${t.titulosMes ? ` · 🏆×${t.titulosMes}` : ""}</span>
              <h3>${esc(j.nombre)}</h3>
            </div>
            ${f.pj ? pill(f.rend) : ""}
          </div>
          <div class="wr-badge">
            <span class="wr-badge-t">${t.etiqueta.emoji} ${esc(t.etiqueta.titulo)}</span>
            <span class="wr-badge-d">${esc(t.etiqueta.bajada)}</span>
          </div>
          ${f.pj ? `<div class="wr-nums">
            <div><b>${f.pj}</b><span>PJ</span></div>
            <div><b>${f.v}-${f.e}-${f.d}</b><span>V-E-D</span></div>
            <div><b>${f.goles}</b><span>Goles</span></div>
            <div><b>${t.figuras}</b><span>Figura ⭐</span></div>
          </div>` : `<p class="muted">Todavía no debuta en ${anio}.</p>`}
          ${mejor || socio ? `<div class="wr-extra">${mejor}${socio}</div>` : ""}
        </a>`;
      }).join("")}</div>
    </section>`;

    const propHTML = ES_ANIO_NUEVO ? propositosHTML(res.propositos, anio) : "";

    return cabecera + kpisHTML + partidoHTML + premiosHTMLTemp + tarjetasHTML + propHTML;
  }

  function propositosHTML(lista, anio) {
    if (!lista || !lista.length) return "";
    const sig = anio + 1;
    return `<section class="card ny-props">
      <header class="card-h"><h2>🥂 Propósitos ${sig}</h2><span class="card-hint">Según los números de ${anio}</span></header>
      <ul class="prop-list">${lista.map((p, i) => `
        <li class="prop" style="--i:${i}">
          <a class="prop-who" href="${urlJugador(p.id)}">${avatar(p.id, 38)}<span>${esc(nombre(p.id))}</span></a>
          <p class="prop-txt"><span class="prop-ic" aria-hidden="true">${p.icono}</span><span>${esc(p.texto)}</span></p>
        </li>`).join("")}</ul>
    </section>`;
  }

  function noEncontrado() {
    return vacio("🤔", "Esta página no existe", '<a href="#/">Volver a la tabla</a>');
  }

  /* ================================================================
     6. GRÁFICO DE EVOLUCIÓN (SVG hecho a mano, sin librerías)
     ================================================================ */

  function pasoBonito(max) {
    const pasos = [1, 2, 3, 5, 6, 10, 12, 15, 20, 25, 30, 50, 60, 100, 150, 200, 300, 500];
    return pasos.find((p) => max / p <= 5) || Math.ceil(max / 5);
  }

  function dibujarGrafico(card) {
    const cont = $(".chart", card);
    if (!cont) return;
    const scope = card.getAttribute("data-scope");
    const modo = cont.getAttribute("data-mode") || "rend";
    const ps = partidosDe(scope);
    const n = ps.length;
    const series = S.evolucion(J, ps).filter((s) => s.pts.some((v) => v != null));
    const W = Math.max(280, Math.round(cont.clientWidth || 640));
    const H = W < 420 ? 220 : 270, L = 42, R = 14, T = 14, B = 30;
    const iw = W - L - R, ih = H - T - B;
    const vals = (s) => (modo === "pts" ? s.pts : s.rend);
    let yMax = 100, paso = 25;
    if (modo === "pts") {
      const m = Math.max(3, ...series.map((s) => Math.max(...s.pts.filter((v) => v != null))));
      paso = pasoBonito(m);
      yMax = Math.ceil(m / paso) * paso;
    }
    const x = (i) => (n === 1 ? L + iw / 2 : L + (i * iw) / (n - 1));
    const y = (v) => T + ih - (v / yMax) * ih;

    let svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="chart-svg" role="img" aria-label="Evolución de ${modo === "pts" ? "puntos acumulados" : "% de rendimiento"} partido a partido">`;
    for (let v = 0; v <= yMax + 0.001; v += paso) {
      svg += `<line class="gl-y" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}${modo === "rend" ? "%" : ""}</text>`;
    }
    const cada = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 44))));
    const etiquetas = [];
    for (let i = 0; i < n; i += cada) etiquetas.push(i);
    if (etiquetas[etiquetas.length - 1] !== n - 1) {
      if (x(n - 1) - x(etiquetas[etiquetas.length - 1]) < 40) etiquetas.pop(); // el último siempre se ve
      etiquetas.push(n - 1);
    }
    etiquetas.forEach((i) => { svg += `<text class="ax" x="${x(i)}" y="${H - 10}" text-anchor="middle">P${ps[i].num}</text>`; });
    svg += `<line class="cross" x1="0" x2="0" y1="${T}" y2="${T + ih}" style="opacity:0"/>`;
    // Pequeño desplazamiento vertical para que las líneas iguales no se tapen
    const k = series.length;
    series.forEach((s, si) => {
      const off = (si - (k - 1) / 2) * 3;
      const v = vals(s);
      let d = "", pen = false;
      v.forEach((val, i) => {
        if (val == null) { pen = false; return; }
        d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${(y(val) + off).toFixed(1)}`;
        pen = true;
      });
      svg += `<path class="ln" d="${d}" pathLength="1" style="--c:${esc(s.color)};--i:${si}"/>`;
      v.forEach((val, i) => {
        if (val == null) return;
        const ultimo = i === v.length - 1;
        svg += `<circle class="pt${ultimo ? " pt-last" : ""}" cx="${x(i).toFixed(1)}" cy="${(y(val) + off).toFixed(1)}" r="${ultimo ? 5 : 3.5}" style="--c:${esc(s.color)}"/>`;
      });
    });
    svg += `<rect class="hit" x="${L - 10}" y="0" width="${iw + 20}" height="${H}" fill="transparent"/></svg>`;
    cont.innerHTML = svg + '<div class="tip" hidden></div>';

    const el = $("svg", cont), tip = $(".tip", cont), cross = $(".cross", cont);
    const mostrar = (clientX) => {
      const rect = el.getBoundingClientRect();
      const px = ((clientX - rect.left) / rect.width) * W;
      const i = n === 1 ? 0 : Math.max(0, Math.min(n - 1, Math.round(((px - L) / iw) * (n - 1))));
      const p = ps[i];
      cross.setAttribute("x1", x(i)); cross.setAttribute("x2", x(i)); cross.style.opacity = 1;
      const filas = series.map((s) => ({ s, v: vals(s)[i], r: p.res[s.id] }))
        .filter((o) => o.v != null)
        .sort((a, b) => b.v - a.v);
      tip.innerHTML = `<b>Partido ${p.num}</b> <span class="muted">${esc(p.fecha.corta)}</span>` + filas.map((o) =>
        `<div class="tip-r" style="--c:${esc(o.s.color)}"><i></i>${esc(nombre(o.s.id))}<span>${modo === "pts" ? o.v + " pts" : pct(o.v)}</span>${o.r ? `<em class="fr fr-${o.r.r}">${o.r.r}</em>` : '<em class="fr fr-x">·</em>'}</div>`).join("");
      tip.hidden = false;
      const left = (x(i) / W) * rect.width;
      tip.style.left = Math.max(8, Math.min(rect.width - tip.offsetWidth - 8, left - tip.offsetWidth / 2)) + "px";
    };
    const ocultar = () => { tip.hidden = true; cross.style.opacity = 0; };
    el.addEventListener("pointermove", (e) => mostrar(e.clientX));
    el.addEventListener("pointerdown", (e) => mostrar(e.clientX));
    el.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch") ocultar(); });
  }

  /* ================================================================
     7. COMPARTIR (texto para WhatsApp e imagen)
     ================================================================ */

  function urlDe(scope) {
    const base = location.href.split("#")[0];
    return base + (scope === "temporada" ? "#/temporada" : "#/mes/" + scope);
  }

  function textoCompartir(scope) {
    const ps = partidosDe(scope);
    const filas = S.tabla(J, ps);
    const medallas = ["🥇", "🥈", "🥉", "🪵"];
    const titulo = scope === "temporada" ? `Temporada${DB.inicio ? ` (desde ${S.nombreMes(DB.inicio).toLowerCase()})` : ""}` : S.nombreMes(scope);
    const infoTemp = ES_NAVIDAD ? NAV_INFO : ES_ANIO_NUEVO ? S.infoAnioNuevo(new Date()) : null;
    const lineas = [`${TEMA.sharePrefix} *${LIGA_C.nombre}* · ${titulo}${TEMA.shareSuffix}`];
    if (infoTemp) lineas.push(`${infoTemp.icono} ${infoTemp.enCelebracion ? infoTemp.textoFeliz : infoTemp.texto}`);
    lineas.push(plural(ps.length, "partido jugado", "partidos jugados"), "");
    filas.forEach((f) => {
      if (!f.pj) { lineas.push(`▫️ ${f.jugador.nombre}: ${sinPartidos(f.id).toLowerCase()}`); return; }
      const m = ES_FESTIVO && f.pos === 1 ? IC_LIDER : (medallas[f.pos - 1] || `${f.pos}.`);
      lineas.push(`${m} *${f.jugador.nombre}*: ${pct(f.rend)} (${f.pts}/${f.ptsMax} pts) · ${f.v}V ${f.e}E ${f.d}D · ${plural(f.goles, "gol", "goles")}`);
    });
    const rachasScope = scope === "temporada" || scope === HOY_MES ? RACHA_ACTUAL : null;
    const pr = S.premios(filas, rachasScope);
    const pich = pr.find((p) => p.id === "pichichi");
    const fuego = pr.find((p) => p.id === "fuego");
    const frio = pr.find((p) => p.id === "frio");
    const extras = [];
    if (pich) extras.push(`👟 Pichichi: ${pich.ids.map(nombre).join(" y ")} (${pich.valor})`);
    if (fuego) extras.push(`🔥 En llamas: ${fuego.ids.map(nombre).join(" y ")} (${fuego.valor} seguidas)`);
    if (frio) extras.push(`🧊 Pecho frío: ${frio.ids.map(nombre).join(" y ")} (${frio.valor} seguidas)`);
    if (ES_NAVIDAD) {
      const navPr = S.premiosNavidad(J, ps, filas, rachasScope);
      const estrella = navPr.find((p) => p.id === "estrella");
      const carbon = navPr.find((p) => p.id === "carbon");
      if (estrella) extras.push(`⭐ Estrella de Belén: ${estrella.ids.map(nombre).join(" y ")} (${plural(estrella.valor, "vez", "veces")})`);
      if (carbon) extras.push(`🪨 Bolsa de carbón: ${carbon.ids.map(nombre).join(" y ")} (${carbon.motivo === "racha" ? carbon.valor + " seguidas" : pct(carbon.valor)})`);
    } else if (ES_ANIO_NUEVO) {
      const nyPr = S.premiosAnioNuevo(J, ps, filas, rachasScope);
      const uvas = nyPr.find((p) => p.id === "uvas");
      const amarillo = nyPr.find((p) => p.id === "amarillo");
      if (uvas) extras.push(`🍇 Las 12 uvas: ${uvas.ids.map(nombre).join(" y ")} (${uvas.valor} PJ con gol)`);
      if (amarillo) extras.push(`💛 Calzoncillo amarillo: ${amarillo.ids.map(nombre).join(" y ")} (${amarillo.motivo === "racha" ? amarillo.valor + " seguidas" : pct(amarillo.valor)})`);
    }
    if (extras.length) lineas.push("", ...extras);
    lineas.push("", urlDe(scope));
    return lineas.join("\n");
  }

  function textoResumen(anio) {
    const res = S.resumenAnio(J, P, anio, HOY_MES);
    const base = location.href.split("#")[0];
    const lineas = [
      `${TEMA.resumenIcon} *Resumen ${anio} · ${LIGA_C.nombre}*`,
      `${plural(res.totalPartidos, "pichanga")} · ${plural(res.totalGoles, "gol", "goles")} (${dec2(res.gpp)} por partido)`,
      "",
    ];
    res.tarjetas.forEach((t) => {
      const f = t.fila;
      if (!f.pj) return;
      lineas.push(`${t.etiqueta.emoji} *${f.jugador.nombre}* — ${t.etiqueta.titulo}: ${pct(f.rend)} · ${f.v}V ${f.e}E ${f.d}D · ${plural(f.goles, "gol", "goles")}`);
    });
    if (res.mejorPartido) {
      lineas.push("", `🔥 Partidazo del año: Partido ${res.mejorPartido.p.num} (${res.mejorPartido.p.fecha.corta}) · ${plural(res.mejorPartido.goles, "gol", "goles")}`);
    }
    if (ES_ANIO_NUEVO) {
      lineas.push("", `🥂 ¡Vamos con todo el ${anio + 1}, Los 400!`);
    }
    lineas.push("", `${base}#/resumen/${anio}`);
    return lineas.join("\n");
  }

  async function copiar(texto) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(texto); return true; }
    } catch (e) { /* seguimos con el plan B */ }
    const ta = document.createElement("textarea");
    ta.value = texto;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;top:-1000px;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }

  async function compartirTexto(scope) {
    const texto = textoCompartir(scope);
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ text: texto }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    toast((await copiar(texto)) ? "Tabla copiada ✅ Pégala en WhatsApp" : "No se pudo copiar 😕");
  }

  async function compartirResumen(anio) {
    const texto = textoResumen(anio);
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ text: texto }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    toast((await copiar(texto)) ? "Resumen copiado ✅ Pégalo en WhatsApp" : "No se pudo copiar 😕");
  }

  function cargarImagen(src) {
    return new Promise((res) => {
      if (!src) return res(null);
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = src;
    });
  }

  function rrect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  async function generarImagen(scope, conFotos) {
    const ps = partidosDe(scope);
    const filas = S.tabla(J, ps);
    const goles = ps.reduce((a, p) => a + Object.keys(p.res).reduce((b, k) => b + p.res[k].g, 0), 0);
    const W = 1080, rowH = 150, top = 330;
    const premiosImg = S.premios(filas, scope === "temporada" || scope === HOY_MES ? RACHA_ACTUAL : null)
      .filter((p) => p.id !== "lider").slice(0, 3);
    const altoPremios = premiosImg.length ? 70 + premiosImg.length * 58 : 0;
    const H = Math.max(1080, top + filas.length * rowH + altoPremios + 150);
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const c = cv.getContext("2d");
    try {
      await Promise.all(["700 120px Teko", "600 56px Teko", "700 44px Barlow", "500 28px Barlow"].map((f) => document.fonts.load(f)));
    } catch (e) { /* si no cargan, usamos las del sistema */ }
    const fotos = {};
    if (conFotos) {
      await Promise.all(filas.map(async (f) => { fotos[f.id] = await cargarImagen(f.jugador.foto); }));
    }

    // fondo (colores centralizados en TEMA.canvas)
    const cvCfg = TEMA.canvas;
    let g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, cvCfg.bgTop); g.addColorStop(1, cvCfg.bgBot);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(W / 2, 140, 10, W / 2, 140, 720);
    g.addColorStop(0, cvCfg.glow1);
    g.addColorStop(1, cvCfg.glow1.replace(/[\d.]+\)$/, "0)"));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (cvCfg.glow2) {
      g = c.createRadialGradient(W * 0.85, H * 0.82, 10, W * 0.85, H * 0.82, 520);
      g.addColorStop(0, cvCfg.glow2); g.addColorStop(1, cvCfg.glow2.replace(/[\d.]+\)$/, "0)"));
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    c.strokeStyle = cvCfg.cancha; c.lineWidth = 3;
    c.beginPath(); c.arc(W / 2, H / 2, 190, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.stroke();

    // decoración de temporada en canvas
    if (cvCfg.deco === "navidad") {
      for (let i = 0; i < 36; i++) {
        const sx = ((i * 197 + 43) % (W - 40)) + 20;
        const sy = ((i * 271 + 89) % (H - 40)) + 20;
        const sr = 1.6 + (i % 4) * 0.9;
        c.fillStyle = `rgba(255,255,255,${0.12 + (i % 5) * 0.04})`;
        c.beginPath(); c.arc(sx, sy, sr, 0, Math.PI * 2); c.fill();
      }
      const coloresLuz = ["#ef4444", "#ffd54f", "#22c55e", "#60a5fa"];
      c.strokeStyle = "rgba(255,255,255,0.18)"; c.lineWidth = 2;
      c.beginPath();
      for (let x = 0; x <= W; x += 20) {
        const ly = 22 + Math.sin((x / W) * Math.PI * 6) * 8;
        if (x === 0) c.moveTo(x, ly); else c.lineTo(x, ly);
      }
      c.stroke();
      for (let i = 0; i < 15; i++) {
        const lx = 44 + i * ((W - 88) / 14);
        const ly = 22 + Math.sin((lx / W) * Math.PI * 6) * 8 + 7;
        const col = coloresLuz[i % coloresLuz.length];
        c.save();
        c.shadowColor = col; c.shadowBlur = 18;
        c.fillStyle = col;
        c.beginPath(); c.arc(lx, ly, 7.5, 0, Math.PI * 2); c.fill();
        c.restore();
      }
    } else if (cvCfg.deco === "anionuevo") {
      // Estrellas doradas y plateadas + destellos de fuegos artificiales
      for (let i = 0; i < 44; i++) {
        const sx = ((i * 211 + 37) % (W - 40)) + 20;
        const sy = ((i * 283 + 61) % (H - 40)) + 20;
        const sr = 1.2 + (i % 3) * 0.9;
        c.fillStyle = i % 2 === 0 ? `rgba(255,213,79,${0.18 + (i % 4) * 0.06})` : `rgba(226,232,240,${0.15 + (i % 4) * 0.05})`;
        c.beginPath(); c.arc(sx, sy, sr, 0, Math.PI * 2); c.fill();
      }
      const estallidos = [
        { x: 130, y: 120, r: 78, col: "#ffd54f" },
        { x: W - 125, y: 135, r: 86, col: "#60a5fa" },
        { x: 74, y: H - 74, r: 54, col: "#c084fc" },
        { x: W - 74, y: H - 74, r: 54, col: "#e2e8f0" },
      ];
      estallidos.forEach((b) => {
        c.save();
        c.strokeStyle = b.col; c.fillStyle = b.col;
        c.shadowColor = b.col; c.shadowBlur = 14;
        for (let k = 0; k < 16; k++) {
          const ang = (k / 16) * Math.PI * 2;
          const len = b.r * (k % 2 === 0 ? 1 : 0.65);
          c.globalAlpha = 0.32; c.lineWidth = 2.4;
          c.beginPath();
          c.moveTo(b.x + Math.cos(ang) * 10, b.y + Math.sin(ang) * 10);
          c.lineTo(b.x + Math.cos(ang) * len, b.y + Math.sin(ang) * len);
          c.stroke();
          c.globalAlpha = 0.65;
          c.beginPath();
          c.arc(b.x + Math.cos(ang) * len, b.y + Math.sin(ang) * len, 3, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
      });
    }

    // título
    c.textAlign = "center"; c.textBaseline = "alphabetic";
    c.shadowColor = cvCfg.shadow; c.shadowBlur = 34;
    c.fillStyle = "#eafff3"; c.font = "700 132px Teko, Impact, sans-serif";
    c.fillText(cvCfg.tituloWrap(LIGA_C.nombre.toUpperCase()), W / 2, 158);
    c.shadowBlur = 0;
    c.fillStyle = cvCfg.acento; c.font = "600 56px Teko, Impact, sans-serif";
    c.fillText((scope === "temporada" ? "Tabla de la temporada" : S.nombreMes(scope)).toUpperCase(), W / 2, 226);
    c.fillStyle = "#93a89c"; c.font = "500 28px Barlow, Arial, sans-serif";
    c.fillText(`${plural(ps.length, "partido")} · ${plural(goles, "gol", "goles")}`, W / 2, 272);

    const colPos = ["#ffd54f", "#cfd8dc", "#e0a26b", "#b98248"];
    filas.forEach((f, i) => {
      const y = top + i * rowH, h = rowH - 22, cy = y + h / 2;
      rrect(c, 56, y, W - 112, h, 26);
      c.fillStyle = f.pos === 1 ? "rgba(255,213,79,0.09)" : "rgba(255,255,255,0.045)"; c.fill();
      c.lineWidth = 2; c.strokeStyle = f.pos === 1 ? "rgba(255,213,79,0.55)" : "rgba(255,255,255,0.08)"; c.stroke();

      c.textAlign = "center";
      c.fillStyle = f.pos ? (colPos[f.pos - 1] || "#e8efe9") : "#5d6b64";
      c.font = "700 76px Teko, Impact, sans-serif";
      c.fillText(f.pos ? String(f.pos) : "–", 122, cy + 26);

      const ax = 236, r = 46;
      c.save();
      c.beginPath(); c.arc(ax, cy, r + 5, 0, Math.PI * 2); c.fillStyle = f.jugador.color; c.fill();
      c.beginPath(); c.arc(ax, cy, r, 0, Math.PI * 2); c.clip();
      const im = fotos[f.id];
      if (im) {
        const lado = Math.min(im.naturalWidth || im.width, im.naturalHeight || im.height);
        c.drawImage(im, ((im.naturalWidth || im.width) - lado) / 2, ((im.naturalHeight || im.height) - lado) / 2, lado, lado, ax - r, cy - r, r * 2, r * 2);
      }
      else {
        c.fillStyle = "#16201c"; c.fillRect(ax - r, cy - r, r * 2, r * 2);
        c.fillStyle = f.jugador.color; c.font = "700 40px Barlow, Arial, sans-serif"; c.textAlign = "center";
        c.fillText(iniciales(f.jugador.nombre), ax, cy + 14);
      }
      c.restore();

      c.textAlign = "left";
      c.fillStyle = "#f2f7f4"; c.font = "700 46px Barlow, Arial, sans-serif";
      c.fillText(f.jugador.nombre + (f.pos === 1 ? "  " + IC_LIDER : ""), 310, cy - 2, 480);
      c.fillStyle = "#93a89c"; c.font = "500 28px Barlow, Arial, sans-serif";
      c.fillText(f.pj ? `${f.pj} PJ · ${f.v}V ${f.e}E ${f.d}D · ${plural(f.goles, "gol", "goles")}` : sinPartidos(f.id), 310, cy + 38, 480);

      if (f.pj) {
        const pw = 172, ph = 66, px = W - 96 - pw, py = cy - ph / 2 - 12;
        rrect(c, px, py, pw, ph, 16); c.fillStyle = colorRend(f.rend); c.fill();
        c.fillStyle = "#06110b"; c.textAlign = "center"; c.font = "700 60px Teko, Impact, sans-serif";
        c.fillText(pct(f.rend), px + pw / 2, py + 52);
        c.fillStyle = "#93a89c"; c.font = "500 24px Barlow, Arial, sans-serif";
        c.fillText(`${f.pts}/${f.ptsMax} pts`, px + pw / 2, py + ph + 30);
      }
    });

    if (premiosImg.length) {
      const cerrado = !(scope === "temporada" || scope === HOY_MES);
      const valorImg = (p) => ({
        pichichi: plural(p.valor, "gol", "goles"), efectivo: dec2(p.valor) + " por PJ", invicto: p.valor + " PJ sin perder",
        infaltable: plural(p.valor, "partido"), fuego: p.valor + " seguidas", frio: p.valor + " seguidas",
      }[p.id] || "");
      let y = top + filas.length * rowH + 30;
      c.textAlign = "left"; c.fillStyle = cvCfg.acento; c.font = "600 44px Teko, Impact, sans-serif";
      c.fillText(cvCfg.premiosTitulo, 70, y);
      premiosImg.forEach((p) => {
        y += 58;
        const titulo = cerrado && (p.id === "fuego" || p.id === "frio") ? p.titulo + " (al cierre)" : p.titulo;
        c.fillStyle = "#f2f7f4"; c.font = "700 34px Barlow, Arial, sans-serif";
        c.fillText(`${p.icono}  ${titulo}: ${p.ids.map(nombre).join(" y ")}`, 70, y, 700);
        c.textAlign = "right"; c.fillStyle = "#93a89c"; c.font = "500 30px Barlow, Arial, sans-serif";
        c.fillText(valorImg(p), W - 70, y, 220);
        c.textAlign = "left";
      });
    }

    c.textAlign = "center"; c.fillStyle = "#5d6b64"; c.font = "500 26px Barlow, Arial, sans-serif";
    const url = location.host ? location.host + location.pathname.replace(/index\.html$/, "") : LIGA_C.nombre;
    c.fillText(`${url}  ·  ${hoy.toLocaleDateString("es-CL")}${cvCfg.pieExtra}`, W / 2, H - 56);
    return cv;
  }

  const aBlob = (cv) => new Promise((res, rej) => {
    try { cv.toBlob((b) => (b ? res(b) : rej(new Error("vacío"))), "image/png"); } catch (e) { rej(e); }
  });

  async function compartirImagen(scope, btn) {
    if (btn) btn.disabled = true;
    toast("Generando imagen…");
    try {
      let blob = await aBlob(await generarImagen(scope, true)).catch(() => null);
      // Abriendo el archivo local (file://) el navegador bloquea las fotos: la hacemos sin fotos.
      if (!blob) blob = await aBlob(await generarImagen(scope, false)).catch(() => null);
      if (!blob) { toast("No se pudo generar la imagen 😕"); return; }
      const nombreArchivo = `los-400-fc-${scope}.png`;
      const file = typeof File === "function" ? new File([blob], nombreArchivo, { type: "image/png" }) : null;
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia("(pointer: coarse)").matches) {
        try { await navigator.share({ files: [file], title: LIGA_C.nombre }); toast(""); return; }
        catch (e) { if (e && e.name === "AbortError") { toast(""); return; } }
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = nombreArchivo;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      toast("Imagen descargada ✅");
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    clearTimeout(toastTimer);
    if (!msg) { t.classList.remove("show"); return; }
    t.textContent = msg;
    t.classList.add("show");
    toastTimer = setTimeout(() => t.classList.remove("show"), 2800);
  }

  /* ================================================================
     8. NAVEGACIÓN, EVENTOS Y ARRANQUE
     ================================================================ */

  function scopePorDefecto() {
    return P.some((p) => p.fecha.mes === HOY_MES) ? HOY_MES : "temporada";
  }

  let primeraVez = true;
  let cuentaTimer = null;
  let fuegosCtrl = null;

  function limpiarCuentaRegresiva() {
    if (cuentaTimer) { clearInterval(cuentaTimer); cuentaTimer = null; }
  }

  function iniciarCuentaRegresiva() {
    limpiarCuentaRegresiva();
    const cd = $(".ny-banner [data-countdown]");
    if (!cd) return;
    const objetivoMs = +cd.getAttribute("data-countdown");
    const anio = +cd.getAttribute("data-anio") || (hoy.getFullYear() + 1);
    const dEl = $('[data-cd="d"]', cd), hEl = $('[data-cd="h"]', cd);
    const mEl = $('[data-cd="m"]', cd), sEl = $('[data-cd="s"]', cd);
    const pad2 = (n) => String(n).padStart(2, "0");

    const tick = () => {
      const c = S.cuentaRegresiva(objetivoMs, new Date());
      if (c.listo) {
        limpiarCuentaRegresiva();
        const banner = cd.closest(".ny-banner");
        if (banner) {
          const ic = $("[data-ny-ic]", banner);
          const tt = $("[data-ny-t]", banner);
          if (ic) ic.textContent = "🥂";
          if (tt) tt.textContent = `¡Feliz ${anio}, Los 400!`;
          const p = document.createElement("p");
          p.className = "nav-banner-s";
          p.textContent = `¡Feliz ${anio}! Que este año vengan más pichangas, más goles y menos lesiones`;
          cd.replaceWith(p);
        }
        if (fuegosCtrl) fuegosCtrl.final();
        return;
      }
      if (dEl) dEl.textContent = String(c.dias);
      if (hEl) hEl.textContent = pad2(c.horas);
      if (mEl) mEl.textContent = pad2(c.minutos);
      if (sEl) sEl.textContent = pad2(c.segundos);
    };
    tick();
    cuentaTimer = setInterval(tick, 1000);
  }

  function router() {
    limpiarCuentaRegresiva();
    const h = location.hash || "#/";
    let m, html, tab = "tabla", titulo = "Tabla";
    if (h === "#/" || h === "#" || h === "#app") { html = vistaTabla(scopePorDefecto()); }
    else if (/^#\/temporada\/?$/.test(h)) { html = vistaTabla("temporada"); titulo = "Temporada"; }
    else if ((m = /^#\/mes\/(\d{4}-\d{2})\/?$/.exec(h)) && S.parseMes(m[1])) { html = vistaTabla(m[1]); titulo = S.nombreMes(m[1]); }
    else if ((m = /^#\/partidos(?:\/(\d{4}-\d{2}))?\/?$/.exec(h)) && (!m[1] || S.parseMes(m[1]))) { tab = "partidos"; titulo = "Partidos"; html = vistaPartidos(m[1] || "temporada"); }
    else if (/^#\/jugadores\/?$/.test(h)) { tab = "plantel"; titulo = "Plantel"; html = vistaPlantel(); }
    else if ((m = /^#\/jugador\/([^/]+)\/?$/.exec(h))) {
      let id = m[1];
      try { id = decodeURIComponent(id); } catch (e) { /* lo dejamos como viene */ }
      tab = "plantel"; titulo = nombre(id); html = vistaJugador(id);
    }
    else if ((m = /^#\/resumen(?:\/(\d{4}))?\/?$/.exec(h))) {
      tab = ""; titulo = `Resumen ${m[1] || anioResumenPorDefecto()}`; html = vistaResumen(m[1]);
    }
    else { html = noEncontrado(); titulo = "No encontrado"; }

    app.innerHTML = html;
    document.title = `${titulo} · ${LIGA_C.nombre}`;
    $$(".tabs [data-tab]").forEach((a) => {
      const on = a.getAttribute("data-tab") === tab;
      a.classList.toggle("on", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    if (!primeraVez) {
      window.scrollTo(0, 0);
      app.focus({ preventScroll: true });
    }
    primeraVez = false;
    despuesDeDibujar();
  }

  function despuesDeDibujar() {
    $$(".chart-card").forEach(dibujarGrafico);
    // números que suben
    $$("[data-count]").forEach((el) => {
      const fin = parseFloat(el.getAttribute("data-count"));
      const dec = +el.getAttribute("data-dec") || 0;
      if (!isFinite(fin) || reduceMotion || fin === 0) return;
      const t0 = performance.now(), dur = 900;
      const paso = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        const e = 1 - Math.pow(1 - k, 3);
        el.textContent = num(fin * e, dec);
        if (k < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    });
    // chips: deja visible el que está activo
    const chipOn = $(".chip.on");
    if (chipOn && chipOn.scrollIntoView) {
      const nav = chipOn.parentElement;
      nav.scrollLeft = chipOn.offsetLeft - nav.clientWidth / 2 + chipOn.clientWidth / 2;
    }
    if (ES_ANIO_NUEVO) iniciarCuentaRegresiva();
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest(".skip")) { e.preventDefault(); app.focus(); return; }
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const a = el.getAttribute("data-action");
    if (a === "share") compartirTexto(el.getAttribute("data-scope"));
    else if (a === "share-resumen") compartirResumen(+el.getAttribute("data-anio"));
    else if (a === "image") compartirImagen(el.getAttribute("data-scope"), el);
    else if (a === "fuegos") {
      if (fuegosCtrl) fuegosCtrl.final();
      else if (reduceMotion) toast("Fuegos pausados por 'reducir movimiento' 🎆");
    } else if (a === "chart-mode") {
      const card = el.closest(".chart-card");
      $(".chart", card).setAttribute("data-mode", el.getAttribute("data-mode"));
      $$(".seg-b", card).forEach((b) => { const on = b === el; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
      dibujarGrafico(card);
    } else if (a === "close-avisos") {
      $("#avisos").innerHTML = "";
    }
  });

  // Si una foto no carga, mostramos las iniciales
  document.addEventListener("error", (e) => {
    const im = e.target;
    if (!im || im.tagName !== "IMG" || !im.classList.contains("av")) return;
    const span = document.createElement("span");
    span.className = im.className + " av-ini";
    span.setAttribute("style", im.getAttribute("style") || "");
    span.setAttribute("aria-hidden", "true");
    span.textContent = im.getAttribute("data-ini") || "?";
    im.replaceWith(span);
  }, true);

  function mostrarAvisos() {
    if (!DB.avisos.length) return;
    $("#avisos").innerHTML = `<div class="alert" role="alert">
      <div><b>⚠️ Revisa js/data.js</b> (${plural(DB.avisos.length, "detalle")}; lo demás se muestra igual):
      <ul>${DB.avisos.slice(0, 8).map((a) => `<li>${esc(a)}</li>`).join("")}${DB.avisos.length > 8 ? `<li>…y ${DB.avisos.length - 8} más</li>` : ""}</ul></div>
      <button type="button" class="alert-x" data-action="close-avisos" aria-label="Cerrar aviso">${icon("x")}</button>
    </div>`;
  }

  // Publicada en usuario.github.io/repo/ deducimos el repo de la dirección; si no, usamos LIGA.repo
  function repoGitHub() {
    const m = /^([a-z0-9-]+)\.github\.io$/i.exec(location.hostname);
    if (m) {
      const partes = location.pathname.split("/").filter(Boolean);
      if (partes.length && /\.html?$/i.test(partes[partes.length - 1])) partes.pop();
      if (partes.length) return { repo: `${m[1]}/${partes[0]}` };
    }
    return LIGA_C.repo ? { repo: LIGA_C.repo } : null;
  }


  function pie() {
    const ult = P[P.length - 1];
    const gh = repoGitHub();
    const repo = gh ? `<a href="https://github.com/${esc(gh.repo)}" target="_blank" rel="noopener">${icon("github")} GitHub</a>` : "";
    const resLink = ES_FESTIVO ? `<a href="#/resumen">✨ Resumen ${anioResumenPorDefecto()}</a>` : "";
    $("#footer").innerHTML = `<span>${TEMA.pieIcon} ${esc(LIGA_C.nombre)}</span>
      <span>${ult ? `Último partido: ${esc(ult.fecha.larga)}` : "Sin partidos todavía"}</span>${resLink}${repo}`;
  }

  /* Motor de fuegos artificiales en <canvas> (solo Año Nuevo y sin prefers-reduced-motion) */
  function iniciarFuegos() {
    const cv = document.createElement("canvas");
    cv.className = "fuegos";
    cv.setAttribute("aria-hidden", "true");
    document.body.insertBefore(cv, document.body.firstChild);
    const ctx = cv.getContext("2d");
    if (!ctx) { cv.remove(); return null; }

    const COLORES = [
      "#ffd54f", "#fbbf24", // dorado
      "#e2e8f0", "#f8fafc", // plata
      "#ef4444", "#fb7185", // rojo
      "#60a5fa", "#38bdf8", // azul
      "#34d399", "#4ade80", // verde
      "#c084fc", "#a855f7", // morado
    ];
    const FORMAS = ["esfera", "anillo", "sauce", "corazon", "pelota"];
    const azar = (a, b) => a + Math.random() * (b - a);
    const elegir = (arr) => arr[Math.floor(Math.random() * arr.length)];

    let W = 0, H = 0, dpr = 1, maxParticulas = 320, escala = 1;
    function ajustar() {
      W = window.innerWidth;
      H = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.max(1, Math.round(W * dpr));
      cv.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      maxParticulas = W < 600 ? 300 : 760;
      escala = Math.max(0.85, Math.min(1.6, Math.min(W, H * 1.2) / 580)); // explosiones acordes a la pantalla
    }
    ajustar();

    const cohetes = [];
    const particulas = [];
    const destellos = [];
    let rafId = 0;
    let ultimoT = 0;
    let proxCohete = 0;
    let finalHasta = 0;
    let frenteHasta = 0;
    let limpio = true;

    function lanzarCohete(enFinal) {
      const x = azar(W * 0.12, W * 0.88);
      const yObj = azar(H * 0.14, H * 0.44);
      // Velocidad inicial para llegar con arco natural hasta yObj
      const vy = -Math.sqrt(2 * 380 * Math.max(120, H - yObj)) * azar(1, 1.06);
      cohetes.push({ x, y: H + 6, vx: azar(-45, 45), vy, yObj, color: elegir(COLORES), forma: elegir(FORMAS), estela: [], enFinal });
    }

    // Una chispa: sale del centro (x, y), guarda su recorrido reciente y se apaga
    function chispa(c, vx, vy, vida, color, size, drag, grav, twinkle) {
      if (particulas.length >= maxParticulas) return;
      particulas.push({ x: c.x, y: c.y, vx: vx * escala, vy: vy * escala, life: vida, maxLife: vida, color, size, drag, grav: grav * escala, twinkle, estela: [] });
    }

    function explotar(c) {
      const n = Math.min(maxParticulas - particulas.length, W < 600 ? 44 : 84);
      if (n < 12) return;
      const col2 = elegir(COLORES);
      const vuelta = Math.PI * 2;
      destellos.push({ x: c.x, y: c.y, color: c.color, life: 0.28, maxLife: 0.28 });

      if (c.forma === "anillo") {
        const vel = azar(170, 215), alto = azar(0.45, 1), giro = azar(-0.5, 0.5);
        for (let i = 0; i < n; i++) {
          const ang = (i / n) * vuelta;
          const ax = Math.cos(ang) * vel, ay = Math.sin(ang) * vel * alto;
          chispa(c, ax * Math.cos(giro) - ay * Math.sin(giro), ax * Math.sin(giro) + ay * Math.cos(giro),
            azar(1.2, 1.6), i % 4 === 0 ? "#f8fafc" : c.color, azar(2, 2.8), 0.96, 70, true);
        }
      } else if (c.forma === "sauce") {
        // Sauce dorado que cae despacio con chispas largas
        for (let i = 0; i < n; i++) {
          const ang = azar(0, vuelta), vel = azar(50, 190);
          chispa(c, Math.cos(ang) * vel, Math.sin(ang) * vel - 25, azar(2, 2.9), i % 3 === 0 ? "#fef08a" : "#ffd54f", azar(1.6, 2.4), 0.955, 105, true);
        }
      } else if (c.forma === "corazon") {
        for (let i = 0; i < n; i++) {
          const t = (i / n) * vuelta;
          const hx = 16 * Math.pow(Math.sin(t), 3);
          const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
          chispa(c, hx * 11, hy * 11, azar(1.3, 1.7), i % 5 === 0 ? "#ffd54f" : "#fb7185", azar(2.2, 3), 0.957, 55, false);
        }
      } else if (c.forma === "pelota") {
        // Pelota: aro plateado, pentágono al centro y costuras hacia el borde
        const aro = Math.floor(n * 0.5), penta = Math.floor(n * 0.3), vel = azar(170, 200), giro = azar(0, vuelta);
        for (let i = 0; i < aro; i++) {
          const ang = (i / aro) * vuelta;
          chispa(c, Math.cos(ang) * vel, Math.sin(ang) * vel, 1.5, "#f8fafc", 2.6, 0.96, 60, false);
        }
        for (let i = 0; i < penta; i++) {
          const u = (i / penta) * 5, lado = Math.floor(u), f = u - lado;
          const a = giro + (lado / 5) * vuelta, b = giro + ((lado + 1) / 5) * vuelta, r = vel * 0.42;
          chispa(c, (Math.cos(a) * (1 - f) + Math.cos(b) * f) * r, (Math.sin(a) * (1 - f) + Math.sin(b) * f) * r, 1.5, "#60a5fa", 2.4, 0.96, 60, false);
        }
        for (let i = 0; i < n - aro - penta; i++) {
          const ang = giro + ((i % 5) / 5) * vuelta, r = vel * azar(0.48, 0.95);
          chispa(c, Math.cos(ang) * r, Math.sin(ang) * r, 1.4, "#93c5fd", 2, 0.96, 60, false);
        }
      } else {
        // Esfera clásica bicolor
        for (let i = 0; i < n; i++) {
          const ang = azar(0, vuelta), vel = 235 * Math.sqrt(azar(0.06, 1));
          chispa(c, Math.cos(ang) * vel, Math.sin(ang) * vel, azar(1.2, 1.9), i % 3 === 0 ? col2 : c.color, azar(1.8, 3), 0.956, 85, i % 3 === 0);
        }
      }
    }

    // Dibuja un tramo del recorrido guardado [x0, y0, x1, y1, ...] hasta el punto actual
    function trazo(e, desde, x, y, alpha, ancho) {
      if (e.length <= desde) return;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = ancho;
      ctx.beginPath();
      ctx.moveTo(e[desde], e[desde + 1]);
      for (let k = desde + 2; k < e.length; k += 2) ctx.lineTo(e[k], e[k + 1]);
      ctx.lineTo(x, y);
      ctx.stroke();
    }

    function cuadro(t) {
      rafId = requestAnimationFrame(cuadro);
      if (!ultimoT) ultimoT = t;
      const dt = Math.min(0.05, Math.max(0.001, (t - ultimoT) / 1000));
      ultimoT = t;

      const enFinal = t < finalHasta;
      cv.classList.toggle("en-frente", t < frenteHasta);

      if (t >= proxCohete) {
        // tope de cohetes en vuelo: en equipos lentos no se amontonan
        if (cohetes.length < (enFinal ? 7 : 2)) lanzarCohete(enFinal);
        proxCohete = t + (enFinal ? azar(230, 380) : azar(1500, 3000));
      }

      // Se limpia y redibuja entero en cada cuadro: así no quedan estelas fantasma
      if (!limpio) ctx.clearRect(0, 0, W, H);
      limpio = !cohetes.length && !particulas.length && !destellos.length;
      if (limpio) return;

      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.globalCompositeOperation = "lighter";

      for (let i = destellos.length - 1; i >= 0; i--) {
        const d = destellos[i];
        d.life -= dt;
        if (d.life <= 0) { destellos.splice(i, 1); continue; }
        const r = 95 * escala;
        const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, r);
        g.addColorStop(0, "#ffffff"); g.addColorStop(0.25, d.color); g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = (d.life / d.maxLife) * 0.45;
        ctx.fillStyle = g;
        ctx.fillRect(d.x - r, d.y - r, r * 2, r * 2);
      }

      for (let i = cohetes.length - 1; i >= 0; i--) {
        const c = cohetes[i];
        c.estela.push(c.x, c.y);
        if (c.estela.length > 28) c.estela.splice(0, 2);
        c.vy += 380 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        ctx.strokeStyle = c.color;
        trazo(c.estela, 0, c.x, c.y, 0.28, 2);
        trazo(c.estela, c.estela.length >> 2 << 1, c.x, c.y, 0.6, 2.4);
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(c.x, c.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        if (c.y <= c.yObj || c.vy >= -25) { explotar(c); cohetes.splice(i, 1); }
      }

      for (let i = particulas.length - 1; i >= 0; i--) {
        const p = particulas[i];
        p.life -= dt;
        if (p.life <= 0) { particulas.splice(i, 1); continue; }
        p.estela.push(p.x, p.y);
        if (p.estela.length > 18) p.estela.splice(0, 2);
        const roce = Math.pow(p.drag, dt * 60);
        p.vx *= roce;
        p.vy = p.vy * roce + p.grav * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const q = p.life / p.maxLife;
        let alpha = Math.min(1, q * 1.7);
        if (p.twinkle && q < 0.55 && Math.random() < 0.4) alpha *= 0.25;
        ctx.strokeStyle = p.color;
        trazo(p.estela, 0, p.x, p.y, alpha * 0.3, p.size * 0.7);
        trazo(p.estela, p.estela.length >> 2 << 1, p.x, p.y, alpha * 0.8, p.size);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }

    function pausar() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }

    function reanudar() {
      if (rafId || document.hidden) return;
      ultimoT = 0;
      rafId = requestAnimationFrame(cuadro);
    }

    function final() {
      const ahora = performance.now();
      finalHasta = ahora + 4000;
      frenteHasta = ahora + 5600;
      cv.classList.add("en-frente");
      lanzarCohete(true);
      lanzarCohete(true);
      proxCohete = ahora + 260;
      reanudar();
    }

    reanudar();
    return { final, pausar, reanudar, ajustar };
  }

  /* Decoración de temporada: solo se monta cuando hay un modo festivo activo */
  function iniciarTema() {
    if (!ES_FESTIVO) return;
    document.body.classList.add(TEMA.clase);
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", TEMA.themeColor);
    const ball = $(".brand-ball");
    if (ball) ball.textContent = TEMA.brandIcon;

    const topbar = $(".topbar");
    if (ES_NAVIDAD) {
      if (topbar) {
        const g = document.createElement("div");
        g.className = "guirnalda";
        g.setAttribute("aria-hidden", "true");
        g.innerHTML = Array.from({ length: 16 }, (_, i) => `<i style="--i:${i}"></i>`).join("");
        topbar.appendChild(g);
      }
      if (!reduceMotion) {
        const n = document.createElement("div");
        n.className = "nieve";
        n.setAttribute("aria-hidden", "true");
        // Copos de seis brazos en tres planos (lejos, medio, cerca) para dar profundidad
        const brazos = (trazo) => [0, 60, 120, 180, 240, 300].map((a) => `<g transform="rotate(${a})">${trazo}</g>`).join("");
        const formas = [
          brazos('<path d="M0 0V-10M0-6l-3-3M0-6l3-3M0-3l-2-2M0-3l2-2"/>'),
          brazos('<path d="M0-1.5V-10M-2.5-7.5L0-10l2.5 2.5M0-5l-2.2-1.6M0-5l2.2-1.6"/>'),
          brazos('<path d="M0 0V-8.5M0-5.5l-2.5-2M0-5.5l2.5-2"/><circle cy="-10" r="1.3" fill="#fff" stroke="none"/>'),
        ];
        const defs = `<svg width="0" height="0" style="position:absolute"><defs>${formas.map((f, k) =>
          `<symbol id="copo${k}" viewBox="-12 -12 24 24" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${f}</symbol>`).join("")}</defs></svg>`;
        const azar = (a, b) => a + Math.random() * (b - a);
        const total = window.innerWidth < 600 ? 30 : 48;
        const copos = [];
        for (let i = 0; i < total; i++) {
          const plano = i % 3; // 0 lejos · 1 medio · 2 cerca
          const tam = [azar(5, 9), azar(10, 16), azar(17, 26)][plano];
          const dur = [azar(17, 25), azar(12, 17), azar(8, 12)][plano];
          const op = [azar(0.35, 0.55), azar(0.6, 0.8), azar(0.85, 0.97)][plano];
          const giro = (Math.random() < 0.5 ? -1 : 1) * Math.round(azar(120, 360));
          const st = `--x:${azar(0, 100).toFixed(1)}%;--s:${tam.toFixed(1)}px;--d:${dur.toFixed(1)}s;--del:${(-azar(0, dur)).toFixed(1)}s;` +
            `--o:${op.toFixed(2)};--dx:${Math.round(azar(12, 42))}px;--sw:${azar(2.8, 5.5).toFixed(1)}s;--rot:${giro}deg`;
          const cuerpo = plano === 0 && i % 2 === 0 ? '<b class="punto"></b>' : `<svg><use href="#copo${i % formas.length}"/></svg>`;
          copos.push(`<i style="${st}"><span>${cuerpo}</span></i>`);
        }
        n.innerHTML = defs + copos.join("");
        document.body.insertBefore(n, document.body.firstChild);
      }
    } else if (ES_ANIO_NUEVO) {
      if (topbar) {
        const l = document.createElement("div");
        l.className = "luces-ny";
        l.setAttribute("aria-hidden", "true");
        l.innerHTML = Array.from({ length: 16 }, (_, i) => `<i style="--i:${i}"></i>`).join("");
        topbar.appendChild(l);
      }
      if (!reduceMotion) {
        fuegosCtrl = iniciarFuegos();
        if (fuegosCtrl) fuegosCtrl.final();
      }
    }
  }

  function fatal() {
    const errores = (window.__erroresDatos || []).map((m) => `<li><code>${esc(m)}</code></li>`).join("");
    document.getElementById("app").innerHTML = `<div class="empty fatal">
      <span class="empty-ic" aria-hidden="true">🛠️</span>
      <h3>No pude leer los datos</h3>
      <p>Seguramente hay un error de tipeo en <code>js/data.js</code>: una coma, una comilla o un corchete que falta.
      Revisa el último cambio que hiciste.</p>
      ${errores ? `<ul class="fatal-err">${errores}</ul>` : ""}
    </div>`;
  }

  let resizeTimer, anchoPrevio = window.innerWidth;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (fuegosCtrl) fuegosCtrl.ajustar();
      if (window.innerWidth === anchoPrevio) return;
      anchoPrevio = window.innerWidth;
      $$(".chart-card").forEach(dibujarGrafico);
    }, 150);
  });

  // Si la página quedó abierta (ej. desde la pantalla de inicio) y cambió el día, recargamos para tener fecha y datos al día
  const diaCarga = hoy.toDateString();
  document.addEventListener("visibilitychange", () => {
    if (ES_NAVIDAD) document.body.classList.toggle("pausa-nieve", document.hidden);
    if (fuegosCtrl) {
      if (document.hidden) fuegosCtrl.pausar();
      else fuegosCtrl.reanudar();
    }
    if (document.visibilityState === "visible" && new Date().toDateString() !== diaCarga) location.reload();
  });

  const ocultarTips = () => {
    $$(".chart .tip").forEach((t) => { t.hidden = true; });
    $$(".chart .cross").forEach((c) => { c.style.opacity = 0; });
  };
  document.addEventListener("pointerdown", (e) => { if (!e.target.closest(".chart")) ocultarTips(); });
  window.addEventListener("scroll", ocultarTips, { passive: true });

  window.addEventListener("hashchange", router);
  iniciarTema();
  mostrarAvisos();
  pie();
  router();
})();
