/* =====================================================================
   LOS 400 FC · DATOS
   ---------------------------------------------------------------------
   Este es el ÚNICO archivo que tienes que editar para cargar partidos.
   ===================================================================== */

const LIGA = {
  nombre: "Los 400 FC",
  inicio: "2026-10",                 // la temporada parte en octubre 2026
  repo: "johaaaaaaan/los-400-fc",   // usuario/repositorio en GitHub
  tema: "auto",                      // "auto" (30 nov – 6 ene), "navidad" o "normal"
};

/* ---------------------------------------------------------------------
   JUGADORES
   id     → el nombre que usas en PARTIDOS (respeta mayúsculas)
   foto   → ruta de la imagen (cuadrada idealmente). Ojo: GitHub
            distingue mayúsculas, "img/Mai.jpg" ≠ "img/mai.jpg"
   color  → color de su línea en los gráficos
   --------------------------------------------------------------------- */
const JUGADORES = [
  { id: "Isra", foto: "img/isra.jpg", color: "#60a5fa" },
  { id: "Mois", foto: "img/mois.jpg", color: "#fbbf24" },
  { id: "Seba", foto: "img/seba.jpg", color: "#c084fc" },
  { id: "Mai",  foto: "img/mai.jpg",  color: "#fb7185" },
];

/* ---------------------------------------------------------------------
   PARTIDOS  (en orden: el más antiguo arriba, el más nuevo abajo)

   fecha  → "AAAA-MM-DD"  (o "AAAA-MM" si no te acuerdas del día)
   Para cada jugador que jugó:   Nombre: ["Resultado", goles]
       "V" = ganó   ·   "E" = empató   ·   "D" = perdió
   Si alguien no jugó, simplemente no lo pongas.
   Opcional:  nota: "texto"   (cancha, marcador, lo que quieras)

   Ejemplo:
   { fecha: "2026-10-26", Isra: ["V", 1], Mois: ["D", 0], Seba: ["V", 3], Mai: ["D", 2] },
   --------------------------------------------------------------------- */
const PARTIDOS = [
  // ── Octubre 2026 ──────────────────────────────────────────────
  { fecha: "2026-10-14", Isra: ["V", 1], Mois: ["V", 2], Seba: ["V", 5], Mai: ["D", 5] },
  { fecha: "2026-10-18", Isra: ["D", 0], Mois: ["V", 0], Seba: ["V", 0], Mai: ["D", 2] },
  { fecha: "2026-10-21", Isra: ["V", 0], Mois: ["D", 3], Seba: ["V", 0], Mai: ["D", 0] },
  { fecha: "2026-10-22", Isra: ["V", 0], Mois: ["D", 1], Seba: ["D", 3], Mai: ["V", 0] },
  { fecha: "2026-10-25", Isra: ["V", 0], Mois: ["D", 1], Seba: ["V", 3], Mai: ["D", 2] },
  { fecha: "2026-11-01", Isra: ["V", 2], Mois: ["V", 0], Seba: ["V", 2], Mai: ["V", 3] },
  { fecha: "2026-11-04", Isra: ["D", 1], Mois: ["D", 2], Seba: ["V", 3], Mai: ["D", 3] },
  { fecha: "2026-11-05", Isra: ["V", 2], Mois: ["V", 4], Mai: ["V", 1] },
  { fecha: "2026-11-08", Isra: ["D", 0], Mois: ["V", 2], Seba: ["D", 4], Mai: ["V", 3] },
  { fecha: "2026-11-11", Isra: ["E", 1], Mois: ["E", 2], Seba: ["E", 2]},
  { fecha: "2026-11-18", Isra: ["V", 2], Mois: ["V", 2], Seba: ["V", 4], Mai: ["V", 3] },
  { fecha: "2026-11-25", Isra: ["V", 1], Mois: ["V", 2], Seba: ["V", 3], Mai: ["V", 0] },
  { fecha: "2026-11-26", Isra: ["D", 1], Mois: ["V", 2], Mai: ["V", 3] },
  { fecha: "2026-11-29", Isra: ["D", 1], Mois: ["D", 2], Seba: ["D", 2], Mai: ["V", 7] },
  { fecha: "2026-12-03", Isra: ["D", 1], Mois: ["D", 2], Mai: ["V", 3] },
  { fecha: "2026-12-13", Isra: ["D", 1], Mois: ["D", 2], Seba: ["D", 3], Mai: ["D", 1] },
  { fecha: "2026-12-16", Isra: ["D", 2], Mois: ["D", 2], Mai: ["V", 3] },
  { fecha: "2026-12-17", Isra: ["D", 2], Mois: ["V", 2], Seba: ["D", 2], Mai: ["V", 2] },
  { fecha: "2026-12-20", Isra: ["V", 1], Mois: ["V", 2], Seba: ["V", 3], Mai: ["D", 3] },
  { fecha: "2026-12-23", Isra: ["D", 1], Mois: ["V", 2], Seba: ["D", 2], Mai: ["D", 2] },
  { fecha: "2026-12-27", Isra: ["V", 2], Mois: ["D", 3], Seba: ["V", 2], Mai: ["D", 1] },

{ fecha: "2026-12-30", Isra: ["V", 3], Mois: ["V", 4], Seba: ["V", 3], Mai: ["D", 4] },

];
