/** Personajes no jugables: rivales (contraparte) y jueces. */

export interface Rival {
  id: string;
  nombre: string;
  apodo: string;
  elo: number;
  nivel: 1 | 2 | 3 | 4 | 5 | 6;
  estilo: string;
  /** Probabilidad aproximada de cometer una pregunta objetable. */
  errores: number;
  /** Disposición a objetar las preguntas del usuario. */
  objeta: number;
  /** Usa lo que el sistema sabe de los patrones del usuario. */
  aprende: boolean;
  frase: string;
  color: string;
}

export const RIVALES: Rival[] = [
  {
    id: "lemos",
    nombre: "Dra. Sofía Lemos",
    apodo: "La recién matriculada",
    elo: 800,
    nivel: 1,
    estilo:
      "Primera audiencia de su carrera. Alegatos correctos pero genéricos, se olvida de anclar en la prueba, casi no objeta y suele hacer preguntas sugestivas en examen directo sin darse cuenta.",
    errores: 0.55,
    objeta: 0.15,
    aprende: false,
    frase: "Leí el expediente tres veces. Creo.",
    color: "#7FB7A4",
  },
  {
    id: "ibarra",
    nombre: "Dr. Tomás Ibarra",
    apodo: "El formalista",
    elo: 1000,
    nivel: 2,
    estilo:
      "Obsesionado con la forma. Objeta todo lo que puede por cuestiones formales, cita normas con precisión, pero su teoría del caso es rígida y le cuesta adaptarse a lo que surge de la prueba.",
    errores: 0.35,
    objeta: 0.55,
    aprende: false,
    frase: "Con todo respeto, Señoría: la pregunta es sugestiva.",
    color: "#A7B4C9",
  },
  {
    id: "zenarruza",
    nombre: "Dra. Paula Zenarruza",
    apodo: "La estratega",
    elo: 1200,
    nivel: 3,
    estilo:
      "Paciente y metódica. Contraexamina con preguntas cortas y cerradas, explota cada contradicción entre declaraciones y la usa en el alegato final.",
    errores: 0.25,
    objeta: 0.4,
    aprende: true,
    frase: "No necesito que el testigo mienta. Me alcanza con que dude.",
    color: "#C9A46A",
  },
  {
    id: "quiroga",
    nombre: "Dr. Hernán Quiroga",
    apodo: "El tiburón",
    elo: 1400,
    nivel: 4,
    estilo:
      "Agresivo y teatral. Presiona a los testigos, objeta seguido para cortar el ritmo del rival y usa un lenguaje persuasivo y emotivo en los alegatos. A veces se excede y se vuelve hostigante.",
    errores: 0.3,
    objeta: 0.7,
    aprende: true,
    frase: "Las audiencias se ganan en los primeros cinco minutos.",
    color: "#D2483F",
  },
  {
    id: "ocampo",
    nombre: "Dra. Mercedes Ocampo",
    apodo: "La catedrática",
    elo: 1600,
    nivel: 5,
    estilo:
      "Profesora titular. Alegatos impecablemente estructurados, citas normativas exactas, objeciones certeras y escasas. Detecta cualquier afirmación sin respaldo probatorio.",
    errores: 0.12,
    objeta: 0.5,
    aprende: true,
    frase: "Lo que no está en el expediente no está en el mundo.",
    color: "#9C8FD0",
  },
  {
    id: "lascano",
    nombre: "Dr. Ignacio Lascano",
    apodo: "El invicto",
    elo: 1850,
    nivel: 6,
    estilo:
      "No perdió un juicio en veinte años. Combina método, presión y precisión; estudia a su oponente y ataca exactamente donde es más débil. Casi nunca comete errores.",
    errores: 0.06,
    objeta: 0.6,
    aprende: true,
    frase: "Ya sé cómo vas a preguntar. Lo vi en tus audiencias anteriores.",
    color: "#F4B740",
  },
];

export interface Juez {
  id: string;
  nombre: string;
  perfil: string;
  temperamento: string;
  /** Exigencia formal con las reglas de litigación, 0-1. */
  rigor: number;
}

export const JUECES: Juez[] = [
  {
    id: "albarracin",
    nombre: "Dra. Inés Albarracín",
    perfil: "Paciente y didáctica",
    temperamento:
      "Paciente y didáctica. Explica brevemente el fundamento de cada resolución y da margen a las partes para reformular. Valora la claridad.",
    rigor: 0.4,
  },
  {
    id: "villafane",
    nombre: "Dr. Ernesto Villafañe",
    perfil: "Formalista y estricto",
    temperamento:
      "Formalista y estricto. Resuelve las objeciones en pocas palabras, corta las divagaciones y llama la atención a quien se aparta de las reglas de litigación.",
    rigor: 0.85,
  },
  {
    id: "cainzo",
    nombre: "Dra. Laura Cainzo",
    perfil: "Pragmática",
    temperamento:
      "Pragmática y ejecutiva. Pide concreción, valora la prueba por encima de la retórica y se impacienta con los alegatos largos sin anclaje probatorio.",
    rigor: 0.6,
  },
];

export const rivalPorId = (id: string) => RIVALES.find((r) => r.id === id) ?? RIVALES[0];
export const juezPorId = (id: string) => JUECES.find((j) => j.id === id) ?? JUECES[0];

export function iniciales(nombre: string): string {
  return nombre
    .replace(/^(Dra?\.|Cabo)\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}
