
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/jobs") {
      try {
        const keyword = (url.searchParams.get("q") || "").trim();
        const country = (url.searchParams.get("country") || "").trim();
        const days = Number(url.searchParams.get("days") || 0);

        const cache = caches.default;

        // La caché depende de la búsqueda, no del filtro de fecha.
        const cacheUrl = new URL("/__cache/jobs", url.origin);
        if (keyword) cacheUrl.searchParams.set("q", keyword);
        if (country) cacheUrl.searchParams.set("country", country);

        const cacheKey = new Request(cacheUrl.toString(), {
          method: "GET"
        });

        let data;
        let cached = false;

        // Primero intentamos recuperar resultados guardados.
        const cachedResponse = await cache.match(cacheKey);

        if (cachedResponse) {
          data = await cachedResponse.json();
          cached = true;
        } else {
          const apiUrl = new URL(
            "https://himalayas.app/jobs/api/search"
          );

          if (keyword) apiUrl.searchParams.set("q", keyword);
          if (country) apiUrl.searchParams.set("country", country);

          apiUrl.searchParams.set("sort", "recent");
          apiUrl.searchParams.set("page", "1");

          const response = await fetch(apiUrl.toString(), {
            headers: {
              "Accept": "application/json"
            }
          });

          if (response.status === 429) {
            return Response.json({
              error: "Himalayas está limitando temporalmente las consultas. Esperá unos minutos y volvé a intentar."
            }, {
              status: 429,
              headers: {
                "Retry-After": response.headers.get("Retry-After") || "60"
              }
            });
          }

          if (!response.ok) {
            return Response.json({
              error: "La fuente de empleos respondió con un error."
            }, {
              status: response.status
            });
          }

          data = await response.json();

          // Guardamos únicamente respuestas exitosas.
          const responseToCache = new Response(
            JSON.stringify(data),
            {
              headers: {
                "Content-Type": "application/json",
                "Cache-Control": "public, max-age=900"
              }
            }
          );

          await cache.put(cacheKey, responseToCache);
        }

        let jobs = data.jobs || [];

        if (days > 0) {
          const cutoff =
            Math.floor(Date.now() / 1000) - days * 86400;

          jobs = jobs.filter(job => {
            const date = Number(job.pubDate || 0);
            return date >= cutoff;
          });
        }

        return Response.json({
          source: "Himalayas",
          total: jobs.length,
          cached,
          jobs: jobs.map(job => ({
            title: job.title,
            company: job.companyName,
            description: job.excerpt,
            employmentType: job.employmentType,
            location: job.locationRestrictions,
            salaryMin: job.minSalary,
            salaryMax: job.maxSalary,
            currency: job.currency,
            date: job.pubDate,
            applicationLink: job.applicationLink,
            sourceName: "Himalayas",
            sourceLink: "https://himalayas.app"
          }))
        });

      } catch (error) {
        return Response.json({
          error: "No pudimos consultar las ofertas en este momento."
        }, {
          status: 500
        });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
