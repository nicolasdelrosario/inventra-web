## Decisions

El layout usa `NEXT_PUBLIC_VERCEL_ENV`. Vercel expone este indicador al compilar vistas previas y producción con el preset de Next.js. La comparación explícita con `preview` y `production` mantiene las compilaciones locales y el desarrollo libres de ambas solicitudes.
