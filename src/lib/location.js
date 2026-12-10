// Interpreta lo que la persona escribe en "¿Dónde?".

import { fold } from "./text.js";

// Países de habla hispana (+ algunos extra) con su código y el idioma de Careerjet.
export const COUNTRIES = [
  { code: "AR", name: "Argentina", careerjet: "es_AR", aliases: ["argentina", "arg", "buenos aires", "caba", "capital federal", "gba", "amba", "cordoba", "rosario", "mendoza", "la plata", "mar del plata", "tucuman", "salta", "neuquen", "longchamps", "adrogue", "lomas de zamora", "quilmes", "lanus", "avellaneda", "almirante brown", "burzaco", "temperley", "banfield", "ezeiza", "florencio varela", "berazategui"] },
  { code: "UY", name: "Uruguay", careerjet: "es_UY", aliases: ["uruguay", "montevideo"] },
  { code: "CL", name: "Chile", careerjet: "es_CL", aliases: ["chile", "santiago de chile"] },
  { code: "MX", name: "Mexico", careerjet: "es_MX", aliases: ["mexico", "cdmx", "guadalajara", "monterrey"] },
  { code: "CO", name: "Colombia", careerjet: "es_CO", aliases: ["colombia", "bogota", "medellin", "cali"] },
  { code: "PE", name: "Peru", careerjet: "es_PE", aliases: ["peru", "lima"] },
  { code: "ES", name: "Spain", careerjet: "es_ES", aliases: ["espana", "spain", "madrid", "barcelona", "valencia", "sevilla"] },
  { code: "PY", name: "Paraguay", careerjet: "es_PY", aliases: ["paraguay", "asuncion"] },
  { code: "BO", name: "Bolivia", careerjet: "es_BO", aliases: ["bolivia", "la paz", "santa cruz de la sierra"] },
  { code: "EC", name: "Ecuador", careerjet: "es_EC", aliases: ["ecuador", "quito", "guayaquil"] },
  { code: "VE", name: "Venezuela", careerjet: "es_VE", aliases: ["venezuela", "caracas"] },
  { code: "CR", name: "Costa Rica", careerjet: "es_CR", aliases: ["costa rica", "san jose de costa rica"] },
  { code: "PA", name: "Panama", careerjet: "es_PA", aliases: ["panama"] },
  { code: "GT", name: "Guatemala", careerjet: "es_GT", aliases: ["guatemala"] },
  { code: "DO", name: "Dominican Republic", careerjet: "es_DO", aliases: ["republica dominicana", "santo domingo"] },
  { code: "PR", name: "Puerto Rico", careerjet: "es_PR", aliases: ["puerto rico"] },
  { code: "US", name: "United States", careerjet: "en_US", aliases: ["estados unidos", "eeuu", "usa", "united states"] },
  { code: "BR", name: "Brazil", careerjet: "pt_BR", aliases: ["brasil", "brazil"] }
];

const REMOTE_WORDS = ["remoto", "remote", "internacional", "international", "worldwide", "cualquier lugar", "todo el mundo", "anywhere"];

// Palabras que indican que un trabajo remoto acepta gente de Latinoamérica o de cualquier lado.
const LATAM_WORDS = ["latam", "latin america", "south america", "americas", "worldwide", "anywhere", "global"];

export function parseLocation(where, fallbackCountryCode) {
  const text = fold(where).trim();
  const result = { raw: String(where || "").trim(), country: null, city: "", remoteOnly: false };

  if (REMOTE_WORDS.some(w => text === w || text.includes(w))) {
    result.remoteOnly = true;
    return result;
  }

  if (text) {
    // Primero buscamos países por nombre, después por ciudades conocidas.
    let found = COUNTRIES.find(c => text.includes(fold(c.name)) || text === c.code.toLowerCase());
    if (!found) found = COUNTRIES.find(c => c.aliases.some(a => text.includes(a)));
    result.country = found || null;

    // Lo que queda (sacando el nombre del país) se usa como ciudad / zona.
    let city = result.raw;
    if (found) {
      for (const word of [found.name, ...found.aliases.slice(0, 2)]) {
        city = city.replace(new RegExp("\\b" + word + "\\b", "i"), "");
      }
    }
    result.city = city.replace(/[,\-]+/g, " ").replace(/\s+/g, " ").trim();
    if (found && fold(result.city) === fold(found.name)) result.city = "";
  }

  if (!result.country && !text && fallbackCountryCode) {
    result.country = COUNTRIES.find(c => c.code === fallbackCountryCode) || null;
  }

  return result;
}

// Para trabajos remotos: ¿acepta postulantes del país elegido?
export function remoteAllowsCountry(locationText, country) {
  if (!country) return true;
  const text = fold(Array.isArray(locationText) ? locationText.join(", ") : locationText);
  if (!text.trim()) return true; // sin restricción = mundial
  if (LATAM_WORDS.some(w => text.includes(w))) return true;
  return text.includes(fold(country.name)) || country.aliases.slice(0, 1).some(a => text.includes(a));
}
