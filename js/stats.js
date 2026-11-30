/* =====================================================================
   LOS 400 FC · Motor de estadísticas
   Funciones puras (no tocan la página), así se pueden probar aparte.
   No necesitas editar este archivo para cargar partidos.
   ===================================================================== */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Stats400 = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
    "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  const DIAS_LARGOS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const PUNTOS = { V: 3, E: 1, D: 0 };
  const PALETA = ["#60a5fa", "#fbbf24", "#c084fc", "#fb7185", "#34d399", "#f97316", "#a3e635", "#22d3ee"];

  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const claveMes = (y, m) => `${y}-${String(m).padStart(2, "0")}`;

  /* ---------- fechas ---------- */

  function parseMes(key) {
    const m = /^(\d{4})-(\d{1,2})$/.exec(String(key == null ? "" : key).trim());
    if (!m) return null;
    const y = +m[1], mo = +m[2];
    if (mo < 1 || mo > 12) return null;
    return { y, m: mo, key: claveMes(y, mo) };
  }

  function nombreMes(key, corto) {
    const p = parseMes(key);
    if (!p) return String(key);
    return corto ? `${MESES_CORTOS[p.m - 1]} ${p.y}` : `${cap(MESES[p.m - 1])} ${p.y}`;
  }

  /* "2026-10-26" o "2026-10" → objeto con todo lo necesario para ordenar y mostrar */
  function parseFecha(str) {
    const s = String(str == null ? "" : str).trim();
    const m = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/.exec(s);
    if (!m) return null;
    const y = +m[1], mo = +m[2], d = m[3] ? +m[3] : null;
    if (mo < 1 || mo > 12) return null;
    const mes = claveMes(y, mo);
    if (d === null) {
      return {
        y, m: mo, d: null, mes, orden: y * 10000 + mo * 100, iso: mes,
        corta: `${MESES_CORTOS[mo - 1]} ${y}`, larga: `${cap(MESES[mo - 1])} ${y}`,
      };
    }
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (d < 1 || dt.getUTCMonth() !== mo - 1) return null; // ej: 2026-02-30
    const wd = dt.getUTCDay();
    return {
      y, m: mo, d, mes, orden: y * 10000 + mo * 100 + d,
      iso: `${mes}-${String(d).padStart(2, "0")}`,
      corta: `${DIAS[wd]} ${d} ${MESES_CORTOS[mo - 1]}`,
      larga: `${cap(DIAS_LARGOS[wd])} ${d} de ${MESES[mo - 1]} ${y}`,
    };
  }

  /* ---------- lectura de data.js ---------- */

  /* Acepta ["V", 2]  (formato oficial), y por las dudas "V2" o { r: "V", g: 2 } */
  function parseEntrada(v) {
    let r, g;
    if (Array.isArray(v)) { r = v[0]; g = v[1]; }
    else if (typeof v === "string") {
      const m = /^\s*([VEDved])\s*(\d+)?\s*$/.exec(v);
      if (!m) return null;
      r = m[1]; g = m[2];
    } else if (v && typeof v === "object") {
      r = v.r != null ? v.r : v.resultado;
      g = v.g != null ? v.g : v.goles;
    } else return null;
    r = String(r == null ? "" : r).trim().toUpperCase();
    if (!Object.prototype.hasOwnProperty.call(PUNTOS, r)) return null;
    if (g === undefined || g === null || g === "") g = 0;
    g = Number(g);
    if (!Number.isInteger(g) || g < 0 || g > 99) return null;
    return { r, g };
  }

  /* Valida y ordena todo. Nunca se cae: lo que no entiende lo deja en "avisos". */
  function normalizar(liga, jugadores, partidos) {
    const avisos = [];
    const lista = [];
    const ids = new Set();

    (Array.isArray(jugadores) ? jugadores : []).forEach((j, i) => {
      if (!j || typeof j.id !== "string" || !j.id.trim()) {
        avisos.push(`El jugador #${i + 1} de JUGADORES no tiene "id".`);
        return;
      }
      if (ids.has(j.id)) { avisos.push(`"${j.id}" está repetido en JUGADORES.`); return; }
      ids.add(j.id);
      lista.push({
        id: j.id,
        nombre: typeof j.nombre === "string" && j.nombre.trim() ? j.nombre : j.id,
        foto: typeof j.foto === "string" ? j.foto : "",
        color: typeof j.color === "string" && j.color ? j.color : PALETA[lista.length % PALETA.length],
        orden: lista.length,
      });
    });

    const inicio = parseMes(liga && liga.inicio);
    if (liga && liga.inicio && !inicio) avisos.push(`LIGA.inicio (${JSON.stringify(liga.inicio)}) debe ser "AAAA-MM".`);
    const inicioOrden = inicio ? inicio.y * 10000 + inicio.m * 100 : 0;

    const out = [];
    (Array.isArray(partidos) ? partidos : []).forEach((p, i) => {
      const n = i + 1;
      if (!p || typeof p !== "object" || Array.isArray(p)) {
        avisos.push(`Partido #${n}: no tiene la forma { fecha: "AAAA-MM-DD", Nombre: ["V", 0] }.`);
        return;
      }
      const f = parseFecha(p.fecha);
      if (!f) {
        avisos.push(`Partido #${n}: la fecha ${JSON.stringify(p.fecha)} no es válida (usa "AAAA-MM-DD" o "AAAA-MM").`);
        return;
      }
      if (f.orden < inicioOrden) {
        avisos.push(`Partido #${n} (${f.corta}) es anterior al inicio de la temporada y no se cuenta.`);
        return;
      }
      const res = {};
      Object.keys(p).forEach((k) => {
        if (k === "fecha" || k === "nota") return;
        if (!ids.has(k)) {
          const sug = lista.find((j) => j.id.toLowerCase() === k.trim().toLowerCase());
          avisos.push(`Partido #${n} (${f.corta}): "${k}" no está en JUGADORES${sug ? `, ¿quisiste decir "${sug.id}"?` : "."}`);
          return;
        }
        const e = parseEntrada(p[k]);
        if (!e) {
          avisos.push(`Partido #${n} (${f.corta}): no entiendo el dato de ${k}: ${JSON.stringify(p[k])}. Debe ser como ["V", 2].`);
          return;
        }
        res[k] = e;
      });
      if (!Object.keys(res).length) {
        avisos.push(`Partido #${n} (${f.corta}): no tiene ningún jugador válido.`);
        return;
      }
      const rs = Object.keys(res).map((k) => res[k].r);
      if (rs.includes("E") && (rs.includes("V") || rs.includes("D"))) {
        avisos.push(`Partido #${n} (${f.corta}): mezcla empates con victorias/derrotas. Si fue empate, todos deberían tener "E".`);
      }
      out.push({ idx: i, fecha: f, nota: typeof p.nota === "string" ? p.nota.trim() : "", res });
    });

    // orden cronológico; si dos partidos tienen la misma fecha, manda el orden del archivo
    out.sort((a, b) => a.fecha.orden - b.fecha.orden || a.idx - b.idx);
    out.forEach((p, i) => { p.num = i + 1; });

    return {
      jugadores: lista,
      partidos: out,
      avisos,
      inicio: inicio ? inicio.key : (out[0] ? out[0].fecha.mes : null),
      inicioConfig: inicio ? inicio.key : null,
    };
  }

  /* ---------- estadísticas ---------- */

  function statsJugador(id, partidos) {
    const hist = [];
    partidos.forEach((p) => { const x = p.res[id]; if (x) hist.push({ p, r: x.r, g: x.g }); });

    const pj = hist.length;
    let v = 0, e = 0, d = 0, goles = 0, conGol = 0, maxGol = 0, hat = 0;
    hist.forEach((h) => {
      if (h.r === "V") v++; else if (h.r === "E") e++; else d++;
      goles += h.g;
      if (h.g > 0) conGol++;
      if (h.g > maxGol) maxGol = h.g;
      if (h.g >= 3) hat++;
    });
    const pts = v * 3 + e;
    const ptsMax = pj * 3;

    // Rachas: los empates ni suman ni cortan la racha.
    const sinE = hist.filter((h) => h.r !== "E");
    let mejorV = 0, peorD = 0, cv = 0, cd = 0;
    sinE.forEach((h) => {
      if (h.r === "V") { cv++; cd = 0; if (cv > mejorV) mejorV = cv; }
      else { cd++; cv = 0; if (cd > peorD) peorD = cd; }
    });
    let racha = null;
    if (sinE.length) {
      const t = sinE[sinE.length - 1].r;
      let n = 0;
      for (let i = sinE.length - 1; i >= 0 && sinE[i].r === t; i--) n++;
      racha = { tipo: t, n };
    }

    return {
      id, pj, v, e, d, goles, pts, ptsMax,
      rend: pj ? (pts / ptsMax) * 100 : null,
      win: pj ? (v / pj) * 100 : null,
      gpp: pj ? goles / pj : null,
      conGol, maxGol, hat, mejorV, peorD, racha,
      forma: hist.slice(-5).map((h) => h.r),
      hist,
    };
  }

  /* Orden de la tabla: % rendimiento → puntos → victorias → goles.
     Quien no ha jugado va al final y no tiene puesto. */
  function comparar(a, b) {
    if (!a.pj !== !b.pj) return a.pj ? -1 : 1;
    return (b.rend || 0) - (a.rend || 0) || b.pts - a.pts || b.v - a.v || b.goles - a.goles || a.orden - b.orden;
  }
  const mismoPuesto = (a, b) => a.pj > 0 && b.pj > 0 &&
    a.rend === b.rend && a.pts === b.pts && a.v === b.v && a.goles === b.goles;

  function tabla(jugadores, partidos) {
    const filas = jugadores.map((j) => Object.assign({ jugador: j, orden: j.orden }, statsJugador(j.id, partidos)));
    filas.sort(comparar);
    let pos = 0;
    filas.forEach((f, i) => {
      if (!f.pj) { f.pos = null; return; }
      if (i === 0 || !mismoPuesto(filas[i - 1], f)) pos = i + 1;
      f.pos = pos;
    });
    return filas;
  }

  /* Cuántos puestos subió (+) o bajó (−) cada uno respecto de antes del último partido */
  function movimientos(jugadores, partidos) {
    const out = {};
    if (partidos.length < 2) return out;
    const antes = {};
    tabla(jugadores, partidos.slice(0, -1)).forEach((f) => { antes[f.id] = f.pos; });
    tabla(jugadores, partidos).forEach((f) => {
      if (f.pos == null) return;
      out[f.id] = antes[f.id] == null ? "nuevo" : antes[f.id] - f.pos;
    });
    return out;
  }

  /* Premios. `rachas` permite usar la racha actual de toda la temporada. */
  function premios(filas, rachas) {
    const jug = filas.filter((f) => f.pj > 0);
    if (!jug.length) return [];
    const rachaDe = (f) => (rachas && rachas[f.id] !== undefined ? rachas[f.id] : f.racha);
    const out = [];
    const mejores = (arr, val, min) => {
      const vals = arr.map(val).filter((x) => x != null);
      if (!vals.length) return [];
      const max = Math.max.apply(null, vals);
      if (!(max >= min)) return [];
      return arr.filter((f) => val(f) === max);
    };
    const add = (id, icono, titulo, ganadores, valor, extra) => {
      if (ganadores.length && ganadores.length <= 2) out.push(Object.assign({ id, icono, titulo, ids: ganadores.map((f) => f.id), valor }, extra || {}));
    };

    const lider = jug.filter((f) => f.pos === 1);
    if (lider.length) out.push({ id: "lider", icono: "👑", titulo: "Líder", ids: lider.map((f) => f.id), valor: lider[0].rend });

    const pich = mejores(jug, (f) => f.goles, 1);
    add("pichichi", "👟", "Pichichi", pich, pich.length ? pich[0].goles : 0);

    const maxPJ = Math.max.apply(null, jug.map((f) => f.pj));
    const minPJ = Math.max(1, Math.ceil(maxPJ / 2));
    const efec = mejores(jug.filter((f) => f.pj >= minPJ), (f) => f.gpp, 0.01);
    const mismo = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
    if (efec.length && !mismo(efec, pich)) add("efectivo", "🎯", "Más efectivo", efec, efec[0].gpp);

    const fuego = mejores(jug, (f) => { const r = rachaDe(f); return r && r.tipo === "V" ? r.n : 0; }, 2);
    add("fuego", "🔥", "En llamas", fuego, fuego.length ? rachaDe(fuego[0]).n : 0);

    const inv = mejores(jug.filter((f) => f.d === 0), (f) => f.pj, 3);
    add("invicto", "🛡️", "Invicto", inv, inv.length ? inv[0].pj : 0);

    const pres = mejores(jug, (f) => f.pj, 1);
    if (pres.length === 1 && jug.length > 1) add("infaltable", "🏃", "Infaltable", pres, pres[0].pj);

    const frio = mejores(jug, (f) => { const r = rachaDe(f); return r && r.tipo === "D" ? r.n : 0; }, 2);
    add("frio", "🧊", "Pecho frío", frio, frio.length ? rachaDe(frio[0]).n : 0);

    return out;
  }

  /* Campeón de cada mes ya terminado (antes de `mesActual`) */
  function campeonesMes(jugadores, partidos, mesActual) {
    const meses = Array.from(new Set(partidos.map((p) => p.fecha.mes))).filter((k) => k < mesActual).sort();
    return meses.map((k) => {
      const t = tabla(jugadores, partidos.filter((p) => p.fecha.mes === k));
      return { mes: k, ids: t.filter((f) => f.pos === 1).map((f) => f.id), filas: t };
    });
  }

  /* Química y duelos entre dos jugadores.
     Mismo resultado (V-V o D-D) = jugaron en el mismo equipo.
     Uno ganó y el otro perdió = jugaron en contra. Empate-empate no se puede saber. */
  function duelo(a, b, partidos) {
    const o = { comunes: 0, juntos: 0, juntosV: 0, juntosD: 0, contraG: 0, contraP: 0, empates: 0 };
    partidos.forEach((p) => {
      const x = p.res[a], y = p.res[b];
      if (!x || !y) return;
      o.comunes++;
      if (x.r === "E" && y.r === "E") o.empates++;
      else if (x.r === y.r) { o.juntos++; if (x.r === "V") o.juntosV++; else o.juntosD++; }
      else if (x.r !== "E" && y.r !== "E") { if (x.r === "V") o.contraG++; else o.contraP++; }
    });
    return o;
  }

  /* Series para el gráfico (null = todavía no debuta) */
  function evolucion(jugadores, partidos) {
    return jugadores.map((j) => {
      let pts = 0, pj = 0;
      const ptsAcum = [], rend = [];
      partidos.forEach((p) => {
        const x = p.res[j.id];
        if (x) { pj++; pts += PUNTOS[x.r]; }
        ptsAcum.push(pj ? pts : null);
        rend.push(pj ? (pts / (pj * 3)) * 100 : null);
      });
      return { id: j.id, color: j.color, pts: ptsAcum, rend };
    });
  }

  /* Meses desde el inicio hasta hoy (o hasta el último partido, si es posterior) */
  function listaMeses(inicio, partidos, hoyKey) {
    const keys = partidos.map((p) => p.fecha.mes);
    const desde = parseMes(inicio || keys[0] || hoyKey);
    if (!desde) return [];
    let hasta = keys.concat([hoyKey]).filter(Boolean).sort().pop() || desde.key;
    if (hasta < desde.key) hasta = desde.key;
    const out = [];
    let y = desde.y, m = desde.m;
    while (claveMes(y, m) <= hasta && out.length < 600) {
      out.push(claveMes(y, m));
      m++; if (m > 12) { m = 1; y++; }
    }
    return out;
  }

  /* Resumen de un partido para mostrarlo */
  function resumenPartido(p, jugadores) {
    const grupos = { V: [], E: [], D: [] };
    let goles = 0, maxG = 0;
    jugadores.forEach((j) => {
      const x = p.res[j.id];
      if (!x) return;
      grupos[x.r].push({ id: j.id, g: x.g });
      goles += x.g;
      if (x.g > maxG) maxG = x.g;
    });
    const figuras = maxG > 0 ? jugadores.filter((j) => p.res[j.id] && p.res[j.id].g === maxG).map((j) => j.id) : [];
    const mezcla = grupos.E.length > 0 && (grupos.V.length + grupos.D.length) > 0;
    return { grupos, goles, maxG, figuras, mezcla };
  }

  /* Cuántas veces fue figura cada uno (el que más goles hizo en el partido, con al menos 1) */
  function figuras(jugadores, partidos) {
    const out = {};
    jugadores.forEach((j) => { out[j.id] = 0; });
    partidos.forEach((p) => resumenPartido(p, jugadores).figuras.forEach((id) => { out[id]++; }));
    return out;
  }

  /* Récords del club en un conjunto de partidos */
  function records(jugadores, partidos) {
    const out = [];
    if (!partidos.length) return out;
    const mejores = (vals, min) => {
      const max = Math.max.apply(null, jugadores.map((j) => vals[j.id] || 0));
      return max >= min ? { valor: max, ids: jugadores.filter((j) => vals[j.id] === max).map((j) => j.id) } : null;
    };

    // Más goles de una persona en un solo partido
    let maxG = 0, marcas = [];
    partidos.forEach((p) => jugadores.forEach((j) => {
      const x = p.res[j.id];
      if (!x || x.g < 1) return;
      if (x.g > maxG) { maxG = x.g; marcas = [{ id: j.id, p }]; }
      else if (x.g === maxG) marcas.push({ id: j.id, p });
    }));
    if (maxG) out.push({ id: "golesPartido", icono: "🥅", titulo: "Más goles en un partido", valor: maxG, ids: marcas.map((m) => m.id), partido: marcas.length === 1 ? marcas[0].p : null });

    // Partido con más goles del grupo (si hay empate, el primero)
    let top = null, topG = 0;
    partidos.forEach((p) => {
      const g = Object.keys(p.res).reduce((a, k) => a + p.res[k].g, 0);
      if (g > topG) { topG = g; top = p; }
    });
    if (top) out.push({ id: "partidoGoles", icono: "💥", titulo: "Partido con más goles", valor: topG, ids: [], partido: top });

    const st = {};
    jugadores.forEach((j) => { st[j.id] = statsJugador(j.id, partidos); });
    const pick = (fn) => { const o = {}; jugadores.forEach((j) => { o[j.id] = fn(st[j.id]); }); return o; };

    const rv = mejores(pick((s) => s.mejorV), 2);
    if (rv) out.push(Object.assign({ id: "rachaV", icono: "🔥", titulo: "Racha más larga de victorias" }, rv));
    const fig = mejores(figuras(jugadores, partidos), 1);
    if (fig) out.push(Object.assign({ id: "figura", icono: "⭐", titulo: "Más veces figura" }, fig));
    const hat = mejores(pick((s) => s.hat), 1);
    if (hat) out.push(Object.assign({ id: "hat", icono: "🎩", titulo: "Más hat-tricks" }, hat));
    const rd = mejores(pick((s) => s.peorD), 2);
    if (rd) out.push(Object.assign({ id: "rachaD", icono: "🧊", titulo: "Racha más larga de derrotas" }, rd));
    return out;
  }

  /* ---------- modo navideño y resumen del año ---------- */

  /* Activo del 30 de noviembre al 6 de enero (fecha local) */
  function esEpocaNavidad(fecha) {
    const d = fecha instanceof Date ? fecha : new Date();
    const m = d.getMonth() + 1;
    const dia = d.getDate();
    return m === 12 || (m === 11 && dia === 30) || (m === 1 && dia <= 6);
  }

  /* Prioridad: query string (?tema=...) → LIGA.tema → fecha automática */
  function resolverTema(temaLiga, temaQuery, fecha) {
    const norm = (v) => String(v == null ? "" : v).trim().toLowerCase();
    const q = norm(temaQuery);
    if (q === "navidad" || q === "normal") return q;
    if (q === "auto") return esEpocaNavidad(fecha) ? "navidad" : "normal";
    const l = norm(temaLiga);
    if (l === "navidad" || l === "normal") return l;
    return esEpocaNavidad(fecha) ? "navidad" : "normal";
  }

  /* Cuenta regresiva y mensaje del banner navideño */
  function infoNavidad(fecha) {
    const d = fecha instanceof Date ? fecha : new Date();
    const y = d.getFullYear(), m = d.getMonth() + 1, dia = d.getDate();
    const hoyUTC = Date.UTC(y, m - 1, dia);

    if (m === 12 && (dia === 24 || dia === 25)) {
      return {
        fase: "navidad",
        icono: "🎅",
        titulo: "¡Feliz Navidad, Los 400!",
        texto: dia === 24
          ? "¡Hoy es Nochebuena! Que el Viejito Pascuero traiga goles"
          : "¡Feliz Navidad! Que el Viejito se raje con puras victorias",
        dias: 0,
        anioResumen: y,
      };
    }
    if (m === 12 && dia >= 26) {
      const dias = Math.round((Date.UTC(y + 1, 0, 1) - hoyUTC) / 86400000);
      return {
        fase: "finAnio",
        icono: "🎆",
        titulo: "¡Felices fiestas, Los 400!",
        texto: dias === 1 ? "¡Mañana es Año Nuevo! Última chance de cerrar arriba" : `Faltan ${dias} días para Año Nuevo`,
        dias,
        anioResumen: y,
      };
    }
    if (m === 1 && dia <= 6) {
      return {
        fase: "anioNuevo",
        icono: "🥂",
        titulo: `¡Feliz ${y}, Los 400!`,
        texto: `¡Feliz ${y}! Que este año vengan más pichangas y menos lesiones`,
        dias: 0,
        anioResumen: y - 1,
      };
    }
    const navUTC = Date.UTC(y, 11, 25);
    const dias = Math.max(0, Math.round((navUTC - hoyUTC) / 86400000));
    return {
      fase: "cuenta",
      icono: "🎄",
      titulo: "¡Feliz Navidad, Los 400!",
      texto: dias === 1 ? "¡Mañana es Navidad!" : `Faltan ${dias} días para Navidad`,
      dias,
      anioResumen: y,
    };
  }

  /* Premios navideños del periodo que se está viendo */
  function premiosNavidad(jugadores, partidos, filas, rachas) {
    const jug = filas.filter((f) => f.pj > 0);
    if (!jug.length) return [];
    const rachaDe = (f) => (rachas && rachas[f.id] !== undefined ? rachas[f.id] : f.racha);
    const out = [];
    const mejores = (arr, val, min) => {
      const vals = arr.map(val).filter((x) => x != null);
      if (!vals.length) return [];
      const max = Math.max.apply(null, vals);
      if (!(max >= min)) return [];
      return arr.filter((f) => val(f) === max);
    };

    // 1. Regalo del Viejito (líder)
    const lider = jug.filter((f) => f.pos === 1);
    if (lider.length) {
      out.push({ id: "regalo", icono: "🎁", titulo: "Regalo del Viejito", ids: lider.map((f) => f.id), valor: lider[0].rend });
    }

    // 2. Bolsa de carbón (racha de derrotas >= 2 o peor % de rendimiento)
    if (jug.length >= 2) {
      const malaRacha = mejores(jug, (f) => { const r = rachaDe(f); return r && r.tipo === "D" ? r.n : 0; }, 2);
      if (malaRacha.length && malaRacha.length <= 2) {
        out.push({ id: "carbon", icono: "🪨", titulo: "Bolsa de carbón", ids: malaRacha.map((f) => f.id), valor: rachaDe(malaRacha[0]).n, motivo: "racha" });
      } else {
        const noLider = jug.filter((f) => f.pos !== 1);
        if (noLider.length) {
          const minRend = Math.min.apply(null, noLider.map((f) => f.rend));
          const peores = noLider.filter((f) => f.rend === minRend);
          if (peores.length && peores.length <= 2) {
            out.push({ id: "carbon", icono: "🪨", titulo: "Bolsa de carbón", ids: peores.map((f) => f.id), valor: minRend, motivo: "rend" });
          }
        }
      }
    }

    // 3. Reno incansable (más partidos jugados)
    const maxPJ = Math.max.apply(null, jug.map((f) => f.pj));
    const renos = jug.filter((f) => f.pj === maxPJ);
    if (renos.length && (renos.length <= 2 || jug.length === 1)) {
      out.push({ id: "reno", icono: "🦌", titulo: "Reno incansable", ids: renos.map((f) => f.id), valor: maxPJ });
    }

    // 4. Mono de nieve (menos goles entre los que jugaron)
    if (jug.length >= 2) {
      const minG = Math.min.apply(null, jug.map((f) => f.goles));
      const maxG = Math.max.apply(null, jug.map((f) => f.goles));
      if (minG < maxG) {
        const monos = jug.filter((f) => f.goles === minG);
        if (monos.length && monos.length <= 2) {
          out.push({ id: "mono", icono: "⛄", titulo: "Mono de nieve", ids: monos.map((f) => f.id), valor: minG });
        }
      }
    }

    // 5. Estrella de Belén (más veces figura)
    const figs = figuras(jugadores, partidos);
    const est = mejores(jug, (f) => figs[f.id] || 0, 1);
    if (est.length && est.length <= 2) {
      out.push({ id: "estrella", icono: "⭐", titulo: "Estrella de Belén", ids: est.map((f) => f.id), valor: figs[est[0].id] });
    }

    return out;
  }

  /* Resumen anual estilo Wrapped (#/resumen) */
  function resumenAnio(jugadores, partidos, anio, mesActual) {
    const anios = Array.from(new Set(partidos.map((p) => p.fecha.y))).sort((a, b) => b - a);
    const ps = partidos.filter((p) => p.fecha.y === anio);
    if (!ps.length) {
      return {
        anio, anios, ps: [], totalPartidos: 0, totalGoles: 0, gpp: 0,
        mesMasActivo: null, diaFavorito: null, totalHat: 0, mejorRacha: null,
        mejorPartido: null, mejorDupla: null, filas: [], tarjetas: [], premiosNav: [],
      };
    }

    const filas = tabla(jugadores, ps);
    const jug = filas.filter((f) => f.pj > 0);
    const figs = figuras(jugadores, ps);
    const champs = campeonesMes(jugadores, ps, mesActual || `${anio + 1}-01`);
    const titulosAnio = {};
    champs.forEach((c) => c.ids.forEach((id) => { titulosAnio[id] = (titulosAnio[id] || 0) + 1; }));

    let totalGoles = 0;
    const porMes = {};
    const porDia = {};
    let mejorPartido = null;
    ps.forEach((p) => {
      const ks = Object.keys(p.res);
      const g = ks.reduce((a, k) => a + p.res[k].g, 0);
      totalGoles += g;
      porMes[p.fecha.mes] = (porMes[p.fecha.mes] || 0) + 1;
      if (p.fecha.d != null) {
        const wd = new Date(Date.UTC(p.fecha.y, p.fecha.m - 1, p.fecha.d)).getUTCDay();
        porDia[wd] = (porDia[wd] || 0) + 1;
      }
      if (!mejorPartido || g > mejorPartido.goles ||
          (g === mejorPartido.goles && ks.length > mejorPartido.nJug) ||
          (g === mejorPartido.goles && ks.length === mejorPartido.nJug && p.num > mejorPartido.p.num)) {
        mejorPartido = { p, goles: g, nJug: ks.length, resumen: resumenPartido(p, jugadores) };
      }
    });

    const topMesKey = Object.keys(porMes).sort((a, b) => porMes[b] - porMes[a] || (a < b ? 1 : -1))[0];
    const mesMasActivo = topMesKey ? { mes: topMesKey, n: porMes[topMesKey] } : null;

    const topDiaKey = Object.keys(porDia).sort((a, b) => porDia[b] - porDia[a])[0];
    const diaFavorito = topDiaKey != null ? { dia: DIAS_LARGOS[+topDiaKey], n: porDia[topDiaKey] } : null;

    const totalHat = filas.reduce((a, f) => a + f.hat, 0);
    const maxRacha = Math.max.apply(null, [0].concat(filas.map((f) => f.mejorV)));
    const mejorRacha = maxRacha >= 2 ? { n: maxRacha, ids: filas.filter((f) => f.mejorV === maxRacha).map((f) => f.id) } : null;

    // Mejor dupla del año (mínimo 3 pichangas juntos en el mismo equipo)
    let mejorDupla = null;
    for (let i = 0; i < jugadores.length; i++) {
      for (let k = i + 1; k < jugadores.length; k++) {
        const d = duelo(jugadores[i].id, jugadores[k].id, ps);
        if (d.juntos < 3) continue;
        const winPct = (d.juntosV / d.juntos) * 100;
        if (!mejorDupla || winPct > mejorDupla.pct ||
            (winPct === mejorDupla.pct && d.juntos > mejorDupla.juntos)) {
          mejorDupla = { a: jugadores[i].id, b: jugadores[k].id, juntos: d.juntos, juntosV: d.juntosV, pct: winPct };
        }
      }
    }

    const maxGoles = jug.length ? Math.max.apply(null, jug.map((f) => f.goles)) : 0;
    const minGoles = jug.length ? Math.min.apply(null, jug.map((f) => f.goles)) : 0;
    const maxPJ = jug.length ? Math.max.apply(null, jug.map((f) => f.pj)) : 0;
    const maxFig = jug.length ? Math.max.apply(null, jug.map((f) => figs[f.id] || 0)) : 0;
    const usados = new Set();

    function elegirTitulo(f) {
      if (!f.pj) return { emoji: "🥾", titulo: "Fichaje en camino", bajada: "Todavía calentando en la banca" };
      const figN = figs[f.id] || 0;
      const candidatos = [];
      if (f.pos === 1 && f.goles === maxGoles && maxGoles > 0) {
        candidatos.push({ k: "patronGol", emoji: "👑", titulo: "El Patrón Goleador", bajada: "Mandó en la tabla y rompió redes todo el año" });
      }
      if (f.pos === 1) {
        candidatos.push({ k: "patron", emoji: "👑", titulo: "El Patrón de la Cancha", bajada: "Cerró el año mirando a todos desde arriba" });
      }
      if (f.goles === maxGoles && maxGoles > 0) {
        candidatos.push({ k: "pichichi", emoji: "⚽", titulo: "El Romperredes", bajada: "La metió hasta con la rodilla" });
      }
      if (f.hat >= 2) {
        candidatos.push({ k: "hat", emoji: "🎩", titulo: "El Mago del Hat-Trick", bajada: "Se llevó la pelota pa' la casa varias veces" });
      }
      if (figN === maxFig && maxFig >= 2) {
        candidatos.push({ k: "figura", emoji: "⭐", titulo: "La Figura del Año", bajada: "Siempre pidiendo la foto después de la pichanga" });
      }
      if (f.pj === maxPJ && maxPJ >= 2) {
        candidatos.push({ k: "incombustible", emoji: "🦌", titulo: "El Incombustible", bajada: "Llega aunque llueva, truene o haya asado" });
      }
      if (f.mejorV >= 3) {
        candidatos.push({ k: "bestia", emoji: "🔥", titulo: "Modo Bestia", bajada: "Cuando agarra vuelo no lo frena nadie" });
      }
      if (f.gpp != null && f.gpp >= 1.5) {
        candidatos.push({ k: "franco", emoji: "🎯", titulo: "El Francotirador", bajada: "Pocas chances, puros golazos" });
      }
      if (f.goles === minGoles && minGoles < maxGoles) {
        candidatos.push({ k: "muralla", emoji: "🛡️", titulo: "Garra sin Gol", bajada: "El arco rival le queda lejos, pero mete como loco" });
      }
      if (f.d >= f.v && f.pj >= 3) {
        candidatos.push({ k: "optimista", emoji: "🪨", titulo: "El Optimista", bajada: "Lo importante es compartir… y el tercer tiempo" });
      }
      candidatos.push({ k: "alma", emoji: "⚡", titulo: "Alma de la Pichanga", bajada: "Sin él no se arma el partido" });
      candidatos.push({ k: "guerrero", emoji: "💪", titulo: "Corazón 400", bajada: "Dejó todo en la cancha cada semana" });

      const elegido = candidatos.find((c) => !usados.has(c.k)) || candidatos[0];
      usados.add(elegido.k);
      return { emoji: elegido.emoji, titulo: elegido.titulo, bajada: elegido.bajada };
    }

    const tarjetas = filas.map((f) => {
      let mejorDia = null;
      f.hist.forEach((h) => {
        if (!mejorDia || h.g > mejorDia.g || (h.g === mejorDia.g && h.r === "V" && mejorDia.r !== "V") ||
            (h.g === mejorDia.g && h.r === mejorDia.r && h.p.num > mejorDia.p.num)) {
          mejorDia = h;
        }
      });
      let socio = null;
      jugadores.forEach((o) => {
        if (o.id === f.id) return;
        const d = duelo(f.id, o.id, ps);
        if (d.juntos < 3) return;
        const winPct = (d.juntosV / d.juntos) * 100;
        if (!socio || winPct > socio.pct || (winPct === socio.pct && d.juntos > socio.juntos)) {
          socio = { id: o.id, juntos: d.juntos, juntosV: d.juntosV, pct: winPct };
        }
      });
      return {
        fila: f,
        figuras: figs[f.id] || 0,
        titulosMes: titulosAnio[f.id] || 0,
        mejorDia,
        socio,
        etiqueta: elegirTitulo(f),
      };
    });

    return {
      anio, anios, ps,
      totalPartidos: ps.length,
      totalGoles,
      gpp: totalGoles / ps.length,
      mesMasActivo,
      diaFavorito,
      totalHat,
      mejorRacha,
      mejorPartido,
      mejorDupla,
      filas,
      tarjetas,
      premiosNav: premiosNavidad(jugadores, ps, filas, null),
    };
  }

  return {
    MESES, MESES_CORTOS, PUNTOS, PALETA, figuras, records,
    claveMes, parseMes, nombreMes, parseFecha, parseEntrada, normalizar,
    statsJugador, comparar, mismoPuesto, tabla, movimientos, premios,
    campeonesMes, duelo, evolucion, listaMeses, resumenPartido,
    esEpocaNavidad, resolverTema, infoNavidad, premiosNavidad, resumenAnio,
  };
});
