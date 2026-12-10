// Motor de búsqueda: consulta todas las fuentes en paralelo, une los resultados,
// saca duplicados, aplica filtros y ordena por fecha.
// Si una fuente falla, las demás siguen funcionando.
//
// Para sumar una fuente nueva: creá un archivo en src/sources/ con la misma forma
// que los demás (name, url, remoteOnly, isConfigured, search) y agregalo a SOURCES.

import himalayas from "./sources/himalayas.js";
import remotive from "./sources/remotive.js";
import jobicy from "./sources/jobicy.js";
import careerjet from "./sources/careerjet.js";
import { duplicateKey } from "./lib/normalize.js";

export const SOURCES = [careerjet, himalayas, remotive, jobicy];

export async function searchJobs({ query, location, filters, client }, env) {
  const wantsOnlyLocal = filters.modality === "onsite" || filters.modality === "hybrid";

  const plans = SOURCES.map(source => {
    if (!source.isConfigured(env)) {
      return { source, skip: { status: "not_configured", message: "Falta configurar la clave de esta fuente" } };
    }
    if (source.remoteOnly && wantsOnlyLocal) {
      return { source, skip: { status: "skipped", message: "Solo tiene trabajos remotos" } };
    }
    if (!source.remoteOnly && location.remoteOnly) {
      return { source, skip: { status: "skipped", message: "Para avisos locales elegí un país o ciudad" } };
    }
    return { source };
  });

  const settled = await Promise.allSettled(plans.map(plan =>
    plan.skip ? Promise.resolve(null) : plan.source.search({ query, location, filters, client }, env)
  ));

  const sources = [];
  let all = [];

  settled.forEach((outcome, i) => {
    const { source, skip } = plans[i];
    const info = { name: source.name, url: source.url };

    if (skip) {
      sources.push({ ...info, ...skip, count: 0 });
    } else if (outcome.status === "fulfilled") {
      const jobs = outcome.value.jobs || [];
      all = all.concat(jobs);
      sources.push({
        ...info,
        status: outcome.value.stale ? "stale" : "ok",
        message: outcome.value.stale ? "La fuente no respondió: mostramos la última copia guardada" : "",
        count: jobs.length
      });
    } else {
      const error = outcome.reason || {};
      console.error(`[${source.name}]`, error.status || "", error.message);
      sources.push({
        ...info,
        status: error.kind === "skipped" ? "skipped" : error.kind || "error",
        message: error.message || "Error desconocido",
        count: 0
      });
    }
  });

  let jobs = all;

  if (filters.modality) jobs = jobs.filter(job => job.modality === filters.modality);
  if (filters.type) jobs = jobs.filter(job => !job.employmentType || job.employmentType === filters.type);
  if (filters.since) {
    jobs = jobs.filter(job => job.date && Date.parse(job.date) >= filters.since);
  }

  // Sacar duplicados (misma oferta en dos fuentes).
  const seen = new Set();
  jobs = jobs.filter(job => {
    const key = duplicateKey(job);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  jobs.sort((a, b) => (Date.parse(b.date || 0) || 0) - (Date.parse(a.date || 0) || 0));

  return { total: jobs.length, jobs: jobs.slice(0, 200), sources };
}
