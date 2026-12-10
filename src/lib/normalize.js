// Formato común: todas las fuentes devuelven ofertas con esta misma forma.
//
// {
//   id, title, company, location, modality ("remote" | "hybrid" | "onsite"),
//   employmentType ("full-time" | "part-time" | "contract" | "temporary" | "internship" | ""),
//   date (ISO o null), description, salary, url, source, sourceUrl
// }

import { fold, shorten, toIsoDate } from "./text.js";

export function makeJob(fields) {
  const title = String(fields.title || "").trim();
  const company = String(fields.company || "").trim();
  const description = shorten(fields.description || "");
  return {
    id: fields.id || fields.url || [fields.source, title, company].join("|"),
    title: title || "Puesto sin título",
    company: company || "Empresa no informada",
    location: String(fields.location || "").trim(),
    modality: fields.modality || guessModality([title, fields.location, description].join(" ")),
    employmentType: normalizeEmployment(fields.employmentType),
    date: toIsoDate(fields.date),
    description,
    salary: String(fields.salary || "").trim(),
    url: fields.url || "",
    source: fields.source,
    sourceUrl: fields.sourceUrl || ""
  };
}

export function guessModality(text) {
  const t = fold(text);
  if (/\b(hibrido|hybrid)\b/.test(t)) return "hybrid";
  if (/\b(remoto|remota|remote|home office|teletrabajo|trabajo desde casa|desde tu casa|work from home)\b/.test(t)) return "remote";
  return "onsite";
}

export function normalizeEmployment(value) {
  const v = fold(value);
  if (!v) return "";
  if (v.includes("part") || v.includes("medio tiempo") || v.includes("media jornada") || v === "p") return "part-time";
  if (v.includes("freelance") || v.includes("contract") || v.includes("contrato") || v === "c") return "contract";
  if (v.includes("temp") || v === "t") return "temporary";
  if (v.includes("intern") || v.includes("pasant") || v.includes("practica") || v === "i") return "internship";
  if (v.includes("full") || v.includes("tiempo completo") || v.includes("jornada completa") || v.includes("permanent") || v === "f") return "full-time";
  return "";
}

// Clave para detectar la misma oferta publicada en dos fuentes.
export function duplicateKey(job) {
  const clean = s => fold(s).replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  return clean(job.title) + "|" + clean(job.company);
}
