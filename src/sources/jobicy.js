// Jobicy: trabajos remotos internacionales.
// Docs: https://github.com/Jobicy/remote-jobs-api
// - Sin clave. Guardamos cada búsqueda 1 hora para no consultar de más.
// - Hay que mantener a Jobicy como fuente y usar su enlace al aviso.

import { cachedFetch, fetchJson } from "../lib/cache.js";
import { makeJob } from "../lib/normalize.js";
import { englishQuery } from "../lib/translate.js";
import { remoteAllowsCountry } from "../lib/location.js";

export default {
  name: "Jobicy",
  url: "https://jobicy.com",
  remoteOnly: true,
  isConfigured: () => true,

  async search({ query, location }) {
    const tag = englishQuery(query).slice(0, 50);
    const apiUrl = new URL("https://jobicy.com/api/jobs");
    apiUrl.searchParams.set("count", "50");
    if (tag.length >= 3) apiUrl.searchParams.set("tag", tag);

    const result = await cachedFetch("jobicy:" + apiUrl.search, { freshFor: 3600, keepFor: 86400 }, async () => {
      const data = await fetchJson(apiUrl.toString(), { headers: { Accept: "application/json" } });
      return (data.jobs || []).map(job => ({
        id: job.id, url: job.url, title: job.jobTitle, company: job.companyName, geo: job.jobGeo,
        type: Array.isArray(job.jobType) ? job.jobType.join(", ") : job.jobType, date: job.pubDate,
        excerpt: job.jobExcerpt, min: job.salaryMin, max: job.salaryMax, cur: job.salaryCurrency, per: job.salaryPeriod
      }));
    });

    const jobs = result.data
      .filter(job => remoteAllowsCountry(job.geo, location.country))
      .map(job => makeJob({
        id: "jobicy:" + job.id,
        title: job.title,
        company: job.company,
        location: (job.geo || "Todo el mundo") + " (remoto)",
        modality: "remote",
        employmentType: job.type,
        date: job.date,
        description: job.excerpt,
        salary: job.min || job.max ? [job.cur, [job.min, job.max].filter(Boolean).join(" – "), job.per ? "/ " + job.per : ""].filter(Boolean).join(" ") : "",
        url: job.url,
        source: "Jobicy",
        sourceUrl: "https://jobicy.com"
      }));

    return { ...result, jobs };
  }
};
