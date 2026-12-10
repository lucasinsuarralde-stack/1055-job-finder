# 1055 Job Finder

Buscador internacional de empleo en español. Junta avisos de varias fuentes legales en una sola pantalla.

Web: https://1055-job-finder.lucasinsuarralde.workers.dev

## Cómo está armado

```
public/index.html        La página que ve la persona (buscador, filtros, favoritos)
src/index.js             El Worker: recibe /api/jobs y sirve la página
src/search.js            Motor: consulta todas las fuentes a la vez, une, saca duplicados, filtra y ordena
src/sources/*.js         Un archivo por fuente (Careerjet, Himalayas, Remotive, Jobicy)
src/lib/                 Ayudas: caché, traducción español→inglés, ubicaciones, formato común
wrangler.jsonc           Configuración de Cloudflare
```

Si una fuente falla o nos limita, las demás siguen funcionando, y se muestra la última copia guardada cuando existe.

## Fuentes

| Fuente | Qué trae | ¿Clave? |
|---|---|---|
| Careerjet | Avisos locales de Argentina y otros países (presencial, híbrido, remoto) | Sí, gratis: secreto `CAREERJET_API_KEY` |
| Himalayas | Remotos internacionales (inglés) | Opcional: secreto `HIMALAYAS_API_KEY` da más cupo |
| Remotive | Remotos internacionales (inglés) | No |
| Jobicy | Remotos internacionales (inglés) | No |

LinkedIn, Indeed, Computrabajo, Bumeran y Workana no tienen una API pública para esto, así que no se usan (no se copian sus páginas).

## Cargar una clave en Cloudflare

Cloudflare → Workers & Pages → 1055-job-finder → Settings → Variables and Secrets → Add → tipo **Secret**,
nombre `CAREERJET_API_KEY`, valor: tu clave → Deploy.

## Sumar una fuente nueva

Copiá uno de los archivos de `src/sources/`, adaptalo a la nueva API y agregalo a la lista `SOURCES` en `src/search.js`.
