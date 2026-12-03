
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/jobs") {
      try {
        const keyword = (url.searchParams.get("q") || "").trim();
        const country = (url.searchParams.get("country") || "").trim();
        const days = Number(url.searchParams.get("days") || 0);

        const cache = caches.default;

        const cacheUrl = new URL("/__cache/jobs", url.origin);
        if (keyword) cacheUrl.searchParams.set("q", keyword);
        if (country) cacheUrl.searchParams.set("country", country);

        const cacheKey = new Request(cacheUrl.toString());

        let data;
        const cachedResponse = await cache.match(cacheKey);

        if (cachedResponse) {
          data = await cachedResponse.json();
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
              "Accept": "application/json",
              "Authorization": `Bearer ${env.HIMALAYAS_API_KEY}`
            }
          });

          if (response.status === 429) {
            return Response.json({
              error: "Himalayas alcanzó temporalmente su límite de consultas. Esperá y volvé a intentar."
            }, { status: 429 });
          }

          if (!response.ok) {
            return Response.json({
              error: response.status === 401
                ? "La clave de Himalayas no fue aceptada. Revisá el secreto en Cloudflare."
                : "La fuente de empleos respondió con un error."
            }, { status: response.status });
          }

          data = await response.json();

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

          jobs = jobs.filter(job => Number(job.pubDate || 0) >= cutoff);
        }

        return Response.json({
          source: "Himalayas",
          total: jobs.length,
          jobs: jobs.map(job => ({
            title: job.title,
            company: job.companyName,
            description: job.excerpt,
            employmentType: job.employmentType,
            location: job.locationRestrictions,
            salaryMin: job.minSalary,
            salaryMax: job.maxSalary,
            salaryPeriod: job.salaryPeriod,
            currency: job.currency,
            date: job.pubDate,
            applicationLink: job.applicationLink,
            sourceName: "Himalayas",
            sourceLink: "https://himalayas.app"
          }))
        }, {
          headers: {
            "Cache-Control": "public, max-age=300"
          }
        });

      } catch (error) {
        return Response.json({
          error: "No pudimos consultar las ofertas en este momento."
        }, { status: 500 });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
