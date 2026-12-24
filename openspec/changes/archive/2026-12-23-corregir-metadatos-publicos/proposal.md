## Why

Los metadatos públicos usan `www.inventra.nicolasdelrosario.com`, un dominio que no resuelve: la URL canónica, el sitemap y la imagen al compartir apuntan a un destino inexistente. `robots.txt`, `sitemap.xml` y `manifest.webmanifest` redirigen al inicio de sesión. La imagen para redes se declara con un tamaño distinto del real y muestra un correo personal.

## What Changes

- Usar el origen desplegado `https://inventra.nicolasdelrosario.com` en los metadatos.
- Servir `robots.txt`, `sitemap.xml` y `manifest.webmanifest` sin sesión.
- Declarar en el manifest los tamaños reales de los iconos.
- Sustituir la imagen para redes por una de 1200 × 630 sin datos personales.
- Incluir en el sitemap las páginas legales y retirar el inicio de sesión de su lista de prioridad.
- Declarar como canónica la dirección de cada página en lugar de la portada en todas.
- Dar título y descripción propios a la demo y al inicio de sesión.
- Retirar de `next.config.mjs` el origen de imágenes de prueba que no se usa y enviar `X-Content-Type-Options` y `X-Frame-Options`, que hoy faltan.

Queda fuera de alcance cambiar el dominio, la indexación de rutas protegidas y las redirecciones de sesión.

## Acceptance Criteria

- Las tres rutas de metadatos responden 200 con su tipo de contenido, con y sin cookie de sesión.
- La portada declara como canónico el origen que responde y su imagen mide lo que declara.
- Las respuestas impiden que otro sitio incruste Inventra en un marco.
- Las rutas protegidas siguen redirigiendo al inicio de sesión.

## Capabilities

### Modified Capabilities

- `experiencia-global`: añade el acceso público a los metadatos del sitio.

## Impact

`src/proxy.ts`, `src/config/site.ts`, `src/app/layout.tsx`, `src/app/manifest.ts`, `src/app/sitemap.ts`, `next.config.mjs`, `public/og-image.png` y sus pruebas.
