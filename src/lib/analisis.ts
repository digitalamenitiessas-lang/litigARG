import type { CuerpoCatedra } from "./catalogo";
import type { Fallo } from "./jurisprudencia";
import { ES_SV, segun } from "./edicion";
import { CUERPOS, NORMAS_POR_ID, normaIdDe, siglaCuerpo } from "./normas";
import type { Cita, CuerpoNormativo, EntradaActa, Norma } from "./types";

/* ------------------------------------------------------------------ */
/* Forma de la pregunta (análisis determinista, sin IA)                */
/* ------------------------------------------------------------------ */

// \b no funciona con letras acentuadas en JS: se usa un lookahead explícito.
const FIN = "(?=[\\s,.;:?¡!]|$)";
const INTERROGATIVOS =
  "qué|que|quién|quien|quiénes|quienes|cómo|como|cuándo|cuando|dónde|donde|adónde|por qué|porqué|cuál|cual|cuáles|cuales|cuánto|cuanto|cuánta|cuanta|cuántos|cuantos|cuántas|cuantas";
const ABIERTAS = new RegExp(`^(¿\\s*)?((a|de|en|con|desde|hasta|por|para|hacia|sobre)\\s+)?(${INTERROGATIVOS})${FIN}`, "i");
// Usted (con o sin pronombre: cuéntele, descríbanos, dígale) y vos (contame, explicá).
const CLITICO = "(le|les|nos|me)?";
const IMPERATIVAS = new RegExp(
  `^(¿\\s*)?(cu[ée]nte${CLITICO}|descr[ií]ba${CLITICO}|expl[ií]que${CLITICO}|rel[áa]te${CLITICO}|d[ií]ga${CLITICO}|ind[ií]que${CLITICO}|n[áa]rre${CLITICO}|det[áa]lle${CLITICO}|mencione|contanos|contame|describí|explicá|relatá|indicá)${FIN}`,
  "i",
);
/** Un vocativo o una muletilla al empezar («Señor Paz, …», «Bien, …», «Ahora, …») no cambia la forma de la pregunta. */
const ENCABEZADO =
  /^((señor|señora|señorita|sr\.?|sra\.?|don|doña|licenciad[oa]|licda?\.?|doctor|doctora|dra?\.?|ingenier[oa]|ing\.?|agente|testigo|perito|perita)(\s+[a-záéíóúüñ.]+){0,3}|bien|muy bien|bueno|ahora|entonces|ok|gracias|perfecto|continuemos|sigamos)\s*,\s*/i;
const SUGESTIVAS_INICIO =
  /^(¿\s*)?(no es (cierto|verdad|correcto)|es (cierto|verdad|correcto) que|verdad que|no es así|usted no|no (vio|estaba|sabía|dijo|es|fue|era|había|tenía|recuerda|estuvo))/i;
// La coletilla tiene que ser palabra aparte: «turno?» o «camino?» no terminan en «¿no?».
const SUGESTIVAS_FIN = /(,?\s*(¿)?\s*(?<![a-záéíóúüñ])(no|verdad|cierto|correcto|no es así|no es cierto)\s*\?\s*)$/i;
const SEGUNDA_PREGUNTA = new RegExp(`\\s(y|o)\\s+(${INTERROGATIVOS})${FIN}`, "i");

export type FormaPregunta = "abierta" | "cerrada" | "sugestiva" | "compuesta";

export function formaPregunta(texto: string): FormaPregunta {
  const limpio = texto.trim().replace(/\s+/g, " ");
  // Lo que va antes de la pregunta («Señor Paz, ¿qué vio?») no cuenta: se analiza desde el primer «¿» o sin el vocativo.
  const apertura = limpio.indexOf("¿");
  let t = apertura > 0 && !/[?]/.test(limpio.slice(0, apertura)) ? limpio.slice(apertura) : limpio;
  for (let i = 0; i < 2 && ENCABEZADO.test(t); i++) t = t.replace(ENCABEZADO, "");
  const signos = (t.match(/\?/g) ?? []).length;
  const tieneSugestivaFin = SUGESTIVAS_FIN.test(t);
  if (signos >= 2 && !tieneSugestivaFin) return "compuesta";
  if (/\?\s*(y|además|también)\s+¿/i.test(t) || SEGUNDA_PREGUNTA.test(t)) return "compuesta";
  if (SUGESTIVAS_INICIO.test(t) || tieneSugestivaFin) return "sugestiva";
  if (ABIERTAS.test(t) || IMPERATIVAS.test(t)) return "abierta";
  return "cerrada";
}

/* ------------------------------------------------------------------ */
/* Citas normativas                                                     */
/* ------------------------------------------------------------------ */

// Siglas y nombres con que se cita cada cuerpo normativo de la edición.
// Argentina: "art. 245 LCT", "art. 1757 CCyCN". El Salvador: "art. 58 CT", "art. 212 Pn.", "art. 209 Pr. Pn.", "art. 11 Cn.".
const ALIAS: [RegExp, CuerpoNormativo][] = segun<[RegExp, CuerpoNormativo][]>(
  [
    [/^(lct|ley de contrato de trabajo|ley 20\.?744)$/i, "LCT"],
    [/^(ccycn|ccc|código civil y comercial( de la nación)?|codigo civil y comercial)$/i, "CCyCN"],
    [/^(ley 24\.?449|ley de tránsito|ley nacional de tránsito|lnt)$/i, "LT"],
    [/^(ley 24\.?240|ldc|ley de defensa del consumidor)$/i, "LDC"],
    [/^(cp|código penal|codigo penal)$/i, "CP"],
    [/^(cn|constitución nacional|constitucion nacional|constitución)$/i, "CN"],
    [/^(cpccn|código procesal civil y comercial( de la nación)?|código procesal civil)$/i, "CPCCN"],
    [/^(cpp (de )?tucum[áa]n|c[óo]digo procesal penal de tucum[áa]n|ley 8\.?933)$/i, "CPPTuc"],
    [/^(cppf|c[óo]digo procesal penal federal|ley 27\.?063)$/i, "CPPF"],
    [/^(cppn|código procesal penal( de la nación)?)$/i, "CPPN"],
    [/^(ley 23\.?737|ley de estupefacientes)$/i, "LE"],
    [/^(cadh|convención americana( sobre derechos humanos)?|pacto de san josé de costa rica)$/i, "CADH"],
  ],
  [
    [/^(cn\.?|constituci[óo]n( de la rep[úu]blica)?( de el salvador)?)$/i, "CN"],
    [/^(c\.?\s?t\.?|c[óo]digo de trabajo)$/i, "CT"],
    [/^(c\.?\s?c\.?|c[óo]digo civil)$/i, "CC"],
    [/^(cpcm|c\.?\s?pr\.?\s?c\.?\s?m\.?|c[óo]digo procesal civil y mercantil)$/i, "CPCM"],
    [/^(lpc|ley de protecci[óo]n al consumidor)$/i, "LPC"],
    [/^(ltttsv|ley de transporte terrestre(, tr[áa]nsito y seguridad vial)?|ley de tr[áa]nsito)$/i, "LTTTSV"],
    [/^(lpeat|ley de procedimientos especiales sobre accidentes de tr[áa]nsito)$/i, "LPEAT"],
    [/^(lrdm|ley de reparaci[óo]n por da[ñn]o moral|ley especial para la regulaci[óo]n de la indemnizaci[óo]n por da[ñn]o moral)$/i, "LRDM"],
    [/^(c\.?\s?pr\.?\s?pn\.?|pr\.?\s?pn\.?|cpp|c[óo]digo procesal penal)$/i, "CPP"],
    [/^(c\.?\s?pn\.?|pn\.?|cp|c[óo]digo penal)$/i, "CP"],
    [/^(cadh|convenci[óo]n americana( sobre derechos humanos)?|pacto de san jos[ée]( de costa rica)?)$/i, "CADH"],
  ],
);

// Más largas primero: en El Salvador, "Pr. Pn." antes que "Pn.", "CPCM" y "CPP" antes que "CP".
const CUERPO_RE = segun(
  "CPP (?:de )?Tucum[áa]n|C[óo]digo Procesal Penal de Tucum[áa]n|Ley 8\\.?933|CPPF|C[óo]digo Procesal Penal Federal|Ley 27\\.?063|Ley 23\\.?737|Ley de Estupefacientes|LCT|Ley de Contrato de Trabajo|Ley 20\\.?744|CCyCN|CCC|C[óo]digo Civil y Comercial(?: de la Naci[óo]n)?|Ley 24\\.?449|Ley (?:Nacional )?de Tr[áa]nsito|LNT|Ley 24\\.?240|LDC|Ley de Defensa del Consumidor|CP|C[óo]digo Penal|CN|Constituci[óo]n(?: Nacional)?|CPCCN|C[óo]digo Procesal Civil(?: y Comercial)?(?: de la Naci[óo]n)?|CPPN|C[óo]digo Procesal Penal(?: de la Naci[óo]n)?|CADH|Convenci[óo]n Americana(?: sobre Derechos Humanos)?",
  "Constituci[óo]n(?: de la Rep[úu]blica)?(?: de El Salvador)?|Cn|C[óo]digo Procesal Civil y Mercantil|CPCM|C\\.?\\s?Pr\\.?\\s?C\\.?\\s?M|C[óo]digo Procesal Penal|C\\.?\\s?Pr\\.?\\s?Pn|Pr\\.?\\s?Pn|CPP|C[óo]digo Penal|C\\.?\\s?Pn|Pn|C[óo]digo de Trabajo|C\\.?\\s?T|C[óo]digo Civil|C\\.?\\s?C|Ley de Protecci[óo]n al Consumidor|LPC|Ley de Transporte Terrestre(?:, Tr[áa]nsito y Seguridad Vial)?|Ley de Tr[áa]nsito|LTTTSV|Ley de Procedimientos Especiales sobre Accidentes de Tr[áa]nsito|LPEAT|Ley de Reparaci[óo]n por Da[ñn]o Moral|LRDM|CP|CADH|Convenci[óo]n Americana(?: sobre Derechos Humanos)?",
);

// Inciso del artículo. Argentina: "inc. 6" o "inc. c" (Ley 23.737). El Salvador también admite "num. 2", "ord. 3º", "lit. a)" y "causal".
const INCISO = segun(
  "(?:\\s*inc(?:iso|\\.)?\\s*(?:\\d+|[a-z](?![a-záéíóúñ])\\)?))?",
  "(?:\\s*(?:inc(?:iso|\\.)?|n[úu]m(?:eral|\\.)?|ord(?:inal|\\.)?|lit(?:eral|\\.)?|causal)\\s*(?:\\d+(?:\\.?[ºª°])?|[a-z](?![a-záéíóúñ])\\)?))?",
);

// Argentina: "art. 245 LCT", "arts. 232, 233 y 245 de la LCT", "artículo 1757 del CCyCN", "art. 34 inc. 6 CP", "art. 52 bis LDC".
// El Salvador: "art. 58 CT", "arts. 50 y 58 del Código de Trabajo", "artículo 2065 CC", "art. 27 num. 2 Pn.", "art. 209 Pr. Pn.".
const CITA_RE = new RegExp(
  `\\b(art(?:s|ículos?|iculos?)?\\.?)\\s+((?:\\d+(?:\\.\\d)?(?:\\s*bis)?${INCISO}(?:\\s*,\\s*|\\s+y\\s+)?)+)\\s*(?:de la |del |de |,\\s*)?(${CUERPO_RE})\\b`,
  "gi",
);

function cuerpoDe(texto: string, extra: CuerpoCatedra[] = []): CuerpoNormativo | null {
  const t = texto.trim();
  for (const [re, c] of ALIAS) if (re.test(t)) return c;
  const n = normalizar(t);
  for (const c of extra) if ([c.sigla, c.ley, c.nombre].some((x) => x && normalizar(x) === n)) return c.sigla;
  return null;
}

const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Regex de citas para los cuerpos que agregó la cátedra (p. ej. "art. 361 CPP Tucumán" o "art. 12 LEIV"). */
function reCuerposExtra(extra: CuerpoCatedra[]): RegExp | null {
  const nombres = extra
    .flatMap((c) => [c.sigla, c.ley, c.nombre])
    .filter((x) => x && x.trim().length > 1)
    .sort((a, b) => b.length - a.length)
    .map((x) => esc(x.trim()).replace(/\\\./g, "\\.?"));
  if (!nombres.length) return null;
  return new RegExp(
    `\\b(art(?:s|ículos?|iculos?)?\\.?)\\s+((?:\\d+(?:\\.\\d)?(?:\\s*bis)?${INCISO}(?:\\s*,\\s*|\\s+y\\s+)?)+)\\s*(?:de la |del |de |,\\s*)?(${nombres.join("|")})(?![\\p{L}\\d])`,
    "giu",
  );
}

/** De dónde salen las normas y los fallos válidos. Sin fuente, rige la base del sistema. */
export interface FuenteCitas {
  normasPorId: Record<string, Norma>;
  cuerposExtra?: CuerpoCatedra[];
  fallos?: Pick<Fallo, "id" | "nombreCorto" | "tribunal" | "fecha">[];
  /** Ids de los fallos aplicables al caso. */
  fallosPertinentes?: string[];
}

const CONTEXTO_FALLO = segun(
  "(fallo|fallos|precedente|precedentes|doctrina|in re|caso|autos|plenario|csjn|corte|jurisprudencia)",
  "(fallo|fallos|precedente|precedentes|doctrina|in re|caso|autos|sentencia|resolucion|referencia|ref|sala|camara|corte|jurisprudencia|amparo|casacion|inconstitucionalidad)",
);

export function extraerCitas(texto: string, pertinentes: string[] = [], fuente?: FuenteCitas): Cita[] {
  const citas: Cita[] = [];
  const vistos = new Set<string>();
  const porId = fuente?.normasPorId ?? NORMAS_POR_ID;
  const extra = fuente?.cuerposExtra ?? [];
  const patrones = [CITA_RE, reCuerposExtra(extra)].filter((x): x is RegExp => Boolean(x));
  for (const re of patrones) {
    for (const m of texto.matchAll(re)) {
      const cuerpo = cuerpoDe(m[3], extra);
      if (!cuerpo) continue;
      const numeros = m[2]
        .split(/\s*,\s*|\s+y\s+/)
        .map((x) => x.trim())
        .filter(Boolean);
      for (const num of numeros) {
        const articulo = !ES_SV
          ? num.replace(/inciso/i, "inc.").replace(/inc\.?\s*/i, "inc. ").replace(/\s+/g, " ")
          : num
              .replace(/°/g, "")
              .replace(/inciso/i, "inc.")
              .replace(/n[úu]meral/i, "num.")
              .replace(/ordinal/i, "ord.")
              .replace(/literal/i, "lit.")
              .replace(/n[úu]m\b/i, "num")
              .replace(/(inc|num|ord|lit)\.?\s*/i, "$1. ")
              .replace(/\s+/g, " ");
        const candidatos = [normaIdDe(cuerpo, articulo), normaIdDe(cuerpo, articulo.split(ES_SV ? / (?:(?:inc|num|ord|lit)\.|causal)/ : " inc")[0])];
        const normaId = candidatos.find((id) => porId[id]) ?? null;
        const etiqueta = `art. ${articulo} ${ES_SV ? siglaCuerpo(cuerpo) : cuerpo === "LT" ? "Ley 24.449" : cuerpo === "LDC" ? "Ley 24.240" : cuerpo}`;
        if (vistos.has(etiqueta)) continue;
        vistos.add(etiqueta);
        citas.push({
          texto: etiqueta,
          normaId,
          estado: !normaId
            ? "fuera_de_base"
            : pertinentes.length && !pertinentes.includes(normaId)
              ? "no_pertinente"
              : "verificada",
        });
      }
    }
  }
  // Jurisprudencia: el nombre del fallo precedido de "fallo", "precedente", "in re"... o entre comillas.
  if (fuente?.fallos?.length) {
    const t = normalizar(texto);
    for (const f of fuente.fallos) {
      const n = esc(normalizar(f.nombreCorto));
      const enContexto = new RegExp(`${CONTEXTO_FALLO}( \\S+){0,4} ${n}( |$)`).test(t);
      const entreComillas = new RegExp(`["“«']\\s*${esc(f.nombreCorto)}`, "i").test(texto);
      if (!enContexto && !entreComillas) continue;
      const pertinente = !fuente.fallosPertinentes || fuente.fallosPertinentes.includes(f.id);
      citas.push({
        texto: `"${f.nombreCorto}" (${!ES_SV && f.tribunal.startsWith("Corte Suprema") ? "CSJN" : f.tribunal.split(",")[0]}, ${f.fecha.slice(0, 4)})`,
        normaId: null,
        falloId: f.id,
        estado: pertinente ? "verificada" : "no_pertinente",
      });
    }
  }
  return citas;
}

export const nombreCuerpo = (c: CuerpoNormativo) => CUERPOS[c]?.nombre ?? c;

/* ------------------------------------------------------------------ */
/* Utilidades                                                           */
/* ------------------------------------------------------------------ */

export function uid(prefijo = "e"): string {
  return `${prefijo}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;
}

export function preguntasPrevias(acta: EntradaActa[], paso: number): string[] {
  return acta.filter((e) => e.paso === paso && e.tipo === "pregunta").map((e) => e.texto);
}

export function normalizar(t: string): string {
  return t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9ñ\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Palabras que aparecen en cualquier pregunta o relato y no dicen de qué hecho se habla. Sin este filtro,
 * «¿Qué pasó esa noche?» se parecía más a «Qué pasó con su celular» (algo que el testigo no sabe) que a su relato.
 */
const VACIAS = new Set(
  (
    "paso pasa pasaron hizo hace hacia hacer dijo dice decir usted ustedes esta este esto estos estas estaba estaban estuvo esos esas aquel aquella aquello como cuando donde porque pero para sobre desde hasta entre durante segun tiene tenia tenian habia hubo fueron puede podria pudo quien quienes cual cuales cuanto cuanta algo nada todo toda todos todas bien solo luego despues antes entonces ahora aqui alli senora senor senoria verdad cierto correcto cuentenos cuente describa relate explique digame diga sabe ocurrio ocurre"
  ).split(" "),
);
export const significativas = (t: string) => new Set(normalizar(t).split(" ").filter((w) => w.length > 3 && !VACIAS.has(w)));

export function similitud(a: string, b: string): number {
  const A = significativas(a);
  const B = significativas(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const w of A) if (B.has(w)) inter++;
  return inter / Math.min(A.size, B.size);
}
