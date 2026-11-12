# Tasks

## 1. Páginas legales

- [x] 1.1 Crear `/terminos` y `/privacidad` como páginas de lectura accesibles, con metadatos, navegación y contenido genérico basado en hechos conocidos y contacto del sitio. Build confirma ambas rutas estáticas.
- [x] 1.2 Habilitar ambas rutas como públicas en proxy y mostrar el grupo Legal existente en el footer; `tests/proxy-session-routing.test.ts` confirma acceso con y sin sesión. Footer y páginas revisados en navegador.
- [x] 1.3 Eliminar borradores Markdown reemplazados y verificar ESLint focalizado, `pnpm typecheck`, `pnpm build`, detector visual (sin hallazgos), validación estricta de OpenSpec y `git diff --check`.
