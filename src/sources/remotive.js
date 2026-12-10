// Remotive: trabajos remotos internacionales.
// Docs: https://github.com/remotive-com/remote-jobs-api
// - Sin clave. Piden consultar como máximo ~4 veces por día y nunca más de 2 por minuto.
//   Por eso bajamos el listado completo cada 6 horas y filtramos acá por palabra clave.
// - Hay que enlazar al aviso de Remotive y nombrar a Remotive como fuente.

import { cachedFetch, fetchJson } from "../lib/cache.js";
import { makeJob } from "../lib/normalize.js";
import { matchesQuery } from "../lib/text.js";
import { queryVariants } from "../lib/translate.js";
import { remoteAllowsCountry } from "../lib/location.js";

export default {
  name: "Remotive",
  url: "https://remotive.com",
  remoteOnly: true,
  isConfigured: () => true,

  async search({ query, location }) {
    const result = await cachedFetch("remotive:all", { freshFor: 6 * 3600, keepFor: 3 * 86400 }, async () => {
      const data = await fetchJson("https://remotive.com/api/remote-jobs", { headers: { Accept: "application/json" } }, 15000);
      return (data.jobs || []).map(job => ({
        id: job.id, url: job.url, title: job.title, company: job.company_name, category: job.category,
        type: job.job_type, date: job.publication_date, where: job.candidate_required_location,
        salary: job.salary, text: String(job.description || "").replace(/<[^>]+>/g, " ").slice(0, 1500)
      }));
    });

    const variants = queryVariants(query);
    const jobs = result.data
      .filter(job => matchesQuery([job.title, job.category, job.text].join(" "), variants))
      .filter(job => remoteAllowsCountry(job.where, location.country))
      .slice(0, 60)
      .map(job => makeJob({
        id: "remotive:" + job.id,
        title: job.title,
        company: job.company,
        location: (job.where || "Todo el mundo") + " (remoto)",
        modality: "remote",
        employmentType: job.type,
        date: job.date,
        description: job.text,
        salary: job.salary,
        url: job.url,
        source: "Remotive",
        sourceUrl: "https://remotive.com"
      }));

    return { ...result, jobs };
  }
};
