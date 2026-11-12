# Design

## Context

Las rutas ya están nombradas en `Routes`, pero `src/proxy.ts` no las trata como públicas. `Footer` filtra el grupo Legal aunque `footerSections` ya contiene ambos enlaces. La superficie existente es una web Next.js con tema claro/oscuro y layout global.

## Goals / Non-Goals

**Goals:** páginas estáticas de lectura con navegación de regreso a portada, buena legibilidad y contacto reutilizado desde `siteConfig`.

**Non-Goals:** formularios, consentimiento, nuevas analíticas/cookies, promesas de disponibilidad o garantías legales.

## Decisions

- Implementar las rutas con páginas App Router server-rendered y metadata estática.
- Usar una presentación editorial simple dentro del sistema visual actual; reutilizar Header/Footer y estilos semánticos existentes.
- Incluir en las rutas públicas el bypass del proxy, de modo que las páginas sigan abiertas con o sin sesión.
- Mantener el contenido en componentes TypeScript y borrar los archivos Markdown que duplicaban el contenido interno.
- Tomar correo y teléfono del `siteConfig`, que ya forman parte de la configuración pública del sitio.

## Risks / Trade-offs

- El texto genérico no reemplaza asesoría ni garantiza cumplimiento legal → redactar solo hechos conocidos, usar el contacto ya público y evitar claims operativos no verificados.
- Una ruta omitida del proxy podría terminar requiriendo sesión o redirigiendo → probar solicitudes con y sin cookie.
