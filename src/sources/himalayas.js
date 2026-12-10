// Himalayas: trabajos remotos internacionales (en inglés).
// Docs: https://himalayas.app/docs/remote-jobs-api
// - No necesita clave. Con clave (secreto HIMALAYAS_API_KEY) hay más cupo: 60/min y 10.000/día.
// - Hay que mostrar el crédito "Himalayas" y usar su applicationLink para postularse.

import { cachedFetch, fetchJson } from "../lib/cache.js";
import { makeJob } from "../lib/normalize.js";
import { englishQuery } from "../lib/translate.js";

export default {
  name: "Himalayas",
  url: "https://himalayas.app",
  remoteOnly: true,
  isConfigured: () => true,

  async search({ query, location }, env) {
    const q = englishQuery(query);
    const country = location.country ? location.country.code : "";

    const apiUrl = new URL("https://himalayas.app/jobs/api/search");
    if (q) apiUrl.searchParams.set("q", q);
    if (country) apiUrl.searchParams.set("country", country);
    apiUrl.searchParams.set("sort", "recent");

    const headers = { Accept: "application/json" };
    // Antes se mandaba "Bearer undefined" cuando no había clave: eso causaba el error 401.
    if (env.HIMALAYAS_API_KEY) headers.Authorization = "Bearer " + env.HIMALAYAS_API_KEY;

    const result = await cachedFetch("himalayas:" + apiUrl.search, { freshFor: 1800, keepFor: 86400 }, async () => {
      const pages = [];
      for (const page of [1, 2]) {
        apiUrl.searchParams.set("page", String(page));
        const data = await fetchJson(apiUrl.toString(), { headers });
        const jobs = data.jobs || [];
        pages.push(...jobs.map(trim));
        if (jobs.length < 20) break;
      }
      return pages;
    });

    return { ...result, jobs: result.data.map(job => makeJob({
      id: job.guid || job.applicationLink,
      title: job.title,
      company: job.companyName,
      location: (job.locationRestrictions || []).length ? job.locationRestrictions.join(", ") + " (remoto)" : "Remoto, todo el mundo",
      modality: "remote",
      employmentType: job.employmentType,
      date: job.pubDate,
      description: job.excerpt,
      salary: salaryText(job),
      url: job.applicationLink,
      source: "Himalayas",
      sourceUrl: "https://himalayas.app"
    })) };
  }
};

function trim(job) {
  return {
    guid: job.guid, title: job.title, companyName: job.companyName, excerpt: job.excerpt,
    employmentType: job.employmentType, pubDate: job.pubDate, applicationLink: job.applicationLink,
    locationRestrictions: (job.locationRestrictions || []).map(l => typeof l === "string" ? l : l?.name || ""),
    minSalary: job.minSalary, maxSalary: job.maxSalary, currency: job.currency, salaryPeriod: job.salaryPeriod
  };
}

function salaryText(job) {
  if (job.minSalary == null && job.maxSalary == null) return "";
  const range = [job.minSalary, job.maxSalary].filter(v => v != null).join(" – ");
  return [job.currency, range, job.salaryPeriod ? "/ " + job.salaryPeriod : ""].filter(Boolean).join(" ");
}
