// Las fuentes de trabajo remoto publican casi todo en inglés.
// Si alguien busca "ventas", también buscamos "sales" en esas fuentes.
// Para sumar una traducción, agregá una línea: "frase en español": ["english", ...]

import { fold } from "./text.js";

const PHRASES = {
  "atencion al cliente": ["customer service", "customer support"],
  "servicio al cliente": ["customer service"],
  "soporte al cliente": ["customer support"],
  "soporte tecnico": ["technical support"],
  "ejecutivo de cuentas": ["account executive"],
  "ejecutivo comercial": ["account executive", "sales executive"],
  "asesor comercial": ["sales representative", "sales advisor"],
  "representante de ventas": ["sales representative"],
  "vendedor telefonico": ["inside sales", "telesales"],
  "ventas telefonicas": ["inside sales", "telesales"],
  "venta telefonica": ["inside sales", "telesales"],
  "community manager": ["community manager", "social media manager"],
  "redes sociales": ["social media"],
  "marketing digital": ["digital marketing"],
  "diseno grafico": ["graphic design"],
  "disenador grafico": ["graphic designer"],
  "analista administrativo": ["administrative analyst", "administrative assistant"],
  "asistente administrativo": ["administrative assistant"],
  "asistente virtual": ["virtual assistant"],
  "recursos humanos": ["human resources", "recruiter"],
  "lider de equipo": ["team lead", "team leader"],
  "gerente comercial": ["sales manager"],
  "jefe de ventas": ["sales manager"],
  "desarrollo de negocios": ["business development"],
  "exito del cliente": ["customer success"],
  "carga de datos": ["data entry"],
  "entrada de datos": ["data entry"]
};

const WORDS = {
  ventas: ["sales"],
  venta: ["sales"],
  vendedor: ["sales representative", "salesperson"],
  vendedora: ["sales representative", "salesperson"],
  comercial: ["sales"],
  telemarketer: ["telemarketer", "inside sales", "telesales"],
  telemarketing: ["telemarketing", "inside sales"],
  teleoperador: ["call center agent"],
  "call center": ["call center"],
  administrativo: ["administrative", "admin assistant"],
  administrativa: ["administrative", "admin assistant"],
  administracion: ["administration"],
  contador: ["accountant"],
  contadora: ["accountant"],
  contabilidad: ["accounting"],
  disenador: ["designer"],
  disenadora: ["designer"],
  diseno: ["design"],
  programador: ["developer", "software engineer"],
  programadora: ["developer", "software engineer"],
  desarrollador: ["developer"],
  desarrolladora: ["developer"],
  docente: ["teacher"],
  profesor: ["teacher", "tutor"],
  profesora: ["teacher", "tutor"],
  traductor: ["translator"],
  traductora: ["translator"],
  redactor: ["copywriter", "writer"],
  redactora: ["copywriter", "writer"],
  logistica: ["logistics"],
  reclutador: ["recruiter"],
  reclutadora: ["recruiter"],
  asistente: ["assistant"],
  soporte: ["support"],
  cliente: ["customer"],
  clientes: ["customer"],
  recepcionista: ["receptionist"],
  cocinero: ["cook", "chef"],
  mozo: ["waiter"],
  enfermero: ["nurse"],
  enfermera: ["nurse"]
};

// Devuelve variantes de búsqueda: la original + traducciones al inglés.
export function queryVariants(query) {
  const original = String(query || "").trim();
  if (!original) return [""];
  const folded = fold(original);
  const variants = new Set([original]);

  for (const [phrase, english] of Object.entries(PHRASES)) {
    if (folded.includes(phrase)) english.forEach(e => variants.add(e));
  }

  if (variants.size === 1) {
    // Traducción palabra por palabra (solo si todas tienen traducción conocida o son neutras).
    const words = folded.split(/\s+/).filter(Boolean);
    const translated = words.map(w => (WORDS[w] ? WORDS[w][0] : null));
    if (translated.some(Boolean)) {
      variants.add(words.map((w, i) => translated[i] || w).join(" "));
    }
    for (const w of words) {
      if (WORDS[w] && words.length === 1) WORDS[w].forEach(e => variants.add(e));
    }
  }

  return [...variants];
}

// Variante principal en inglés (para APIs que aceptan una sola palabra clave).
export function englishQuery(query) {
  const variants = queryVariants(query);
  return variants.length > 1 ? variants[1] : variants[0];
}
