// Careerjet: buscador que junta avisos de miles de sitios de cada país
// (incluye Argentina, México, Chile, Colombia, España y más). Trabajos presenciales, híbridos y remotos.
// Docs: https://www.careerjet.com/partners/api
// - Necesita una clave gratis de "publisher", cargada en Cloudflare como secreto CAREERJET_API_KEY.
// - Pide la IP y el navegador de quien busca, por eso no guardamos estas búsquedas en caché.

import { fetchJson, SourceError } from "../lib/cache.js";
import { makeJob } from "../lib/normalize.js";

export default {
  name: "Careerjet",
  url: "https://www.careerjet.com",
  remoteOnly: false,
  isConfigured: env => Boolean(env.CAREERJET_API_KEY),

  async search({ query, location, filters, client }, env) {
    const country = location.country;
    if (!country) {
      throw new SourceError("Elegí un país para ver avisos locales", { kind: "skipped" });
    }

    const apiUrl = new URL("https://search.api.careerjet.net/v4/query");
    apiUrl.searchParams.set("locale_code", country.careerjet);
    if (query) apiUrl.searchParams.set("keywords", filters.modality === "remote" ? query + " remoto" : query);
    if (location.city) apiUrl.searchParams.set("location", location.city);
    apiUrl.searchParams.set("sort", "date");
    apiUrl.searchParams.set("page_size", "50");
    apiUrl.searchParams.set("user_ip", client.ip || "1.1.1.1");
    apiUrl.searchParams.set("user_agent", client.userAgent || "Mozilla/5.0");
    if (filters.type === "full-time") apiUrl.searchParams.set("work_hours", "f");
    if (filters.type === "part-time") apiUrl.searchParams.set("work_hours", "p");
    if (filters.type === "contract") apiUrl.searchParams.set("contract_type", "c");
    if (filters.type === "temporary") apiUrl.searchParams.set("contract_type", "t");

    const headers = {
      Accept: "application/json",
      Authorization: "Basic " + btoa(env.CAREERJET_API_KEY + ":"),
      Referer: client.referer || "https://1055-job-finder.lucasinsuarralde.workers.dev/"
    };
    let data = await fetchJson(apiUrl.toString(), { headers });

    // Si la ubicación es ambigua, Careerjet sugiere opciones: usamos la primera.
    if (data.type === "LOCATIONS") {
      const suggestion = (data.solveLocations || [])[0];
      if (!suggestion) {
        throw new SourceError("Careerjet no reconoce esa ubicación. Probá con una ciudad o provincia más conocida.", { kind: "skipped" });
      }
      apiUrl.searchParams.set("location", suggestion.name);
      data = await fetchJson(apiUrl.toString(), { headers });
    }

    const jobs = (data.jobs || []).map(job => makeJob({
      id: job.url,
      title: job.title,
      company: job.company,
      location: job.locations || job.location || country.name,
      employmentType: job.contract_type || job.work_hours || "",
      date: job.date,
      description: job.description,
      salary: job.salary,
      url: job.url,
      source: "Careerjet",
      sourceUrl: "https://www.careerjet.com"
    }));

    return { jobs, fromCache: false, stale: false };
  }
};
