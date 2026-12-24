# Instrucciones para agentes

## Antes de empezar
- Recupera el contexto relevante de Engram al iniciar tareas relacionadas con trabajo previo.
- Revisa el código y los patrones existentes en los archivos afectados antes de proponer cambios.
- Conserva cambios ajenos al encargo; no reviertas ni sobrescribas trabajo existente.
- No guardes secretos, credenciales ni estado privado del equipo en el repositorio o en Engram.

## Especificaciones y cambios
- Documenta **cada cambio**, incluso correcciones de errores y mejoras, con OpenSpec.
- Antes de implementar, identifica la especificación existente o crea/actualiza una propuesta con alcance, criterios de aceptación y tareas.
- Mantén la especificación sincronizada con la implementación; al completar, verifica y archívala según el flujo OpenSpec del proyecto. Usa `openspec/config.yaml` y los comandos/instrucciones disponibles (`openspec instructions`, `openspec status`, `openspec validate`, `openspec archive`).
- Si el CLI o el flujo OpenSpec no está disponible, informa el bloqueo y acuerda cómo proceder; no inventes comandos, no instales herramientas ni omitas la documentación silenciosamente.
- No consideres este archivo de instrucciones una especificación de producto.

## Diseño e implementación
- Sigue las convenciones del proyecto: Next.js, React y TypeScript; API con Elysia; persistencia con Drizzle/PostgreSQL y validación con Zod.
- Para módulos de dominio, sigue el patrón existente `src/models/<modulo>/` (`schemas.ts`, `queries.ts`, `forms.ts`, `mvc/controller.ts`, `mvc/service.ts` y `components/`) cuando corresponda.
- Mantén el esquema de base de datos en `src/server/db/schema.ts` y registra rutas API siguiendo `src/app/api/[[...slugs]]/route.ts`.
- Prefiere el cambio más pequeño que resuelva el alcance completo. Reutiliza utilidades y componentes existentes; evita dependencias y abstracciones innecesarias.
- Escribe código legible para personas: nombres explícitos, flujo sencillo y formato coherente con los archivos cercanos. Comenta solo decisiones cuyo motivo no sea evidente en el código.
- Valida datos en los límites de confianza y aplica autorización en el servidor, incluida la separación por tenant cuando corresponda.
- Respeta las reglas de dominio y la integridad de datos. No hagas cambios destructivos en datos, migraciones o esquema sin autorización explícita.
- En operaciones relacionadas con inventario, conserva la coherencia de existencias, lotes y kardex conforme a las reglas existentes.
- Actualiza o añade pruebas cuando el cambio introduzca lógica relevante o cambie comportamiento observable.

## Verificación y entrega
- Usa los scripts existentes: `pnpm lint`, `pnpm typecheck` y `pnpm build` según el alcance y el tiempo disponible.
- Ejecuta pruebas focalizadas para la lógica modificada si existe una suite aplicable; no afirmes que las pruebas pasan si no las ejecutaste.
- Revisa el diff para confirmar que solo incluye el trabajo solicitado y que no contiene cambios accidentales.
- En la entrega, resume qué cambió, qué verificaciones se ejecutaron y qué quedó pendiente o entraña riesgo.
- Al completar y verificar una feature, corrección u otro cambio, crea los commits correspondientes, atómicos y limitados a ese alcance. Usa mensajes en inglés con el formato `<tipo>: :<emoji>: <descripción>` (por ejemplo, `feat: :sparkles: implement CRUD operations and UI components` o `fix: :bug: conditionally render devtools provider in production`); si tienes dudas, revisa los mensajes recientes con `git log`.
- Antes de commitear, prepara únicamente archivos del cambio y sus especificaciones o pruebas asociadas; deja fuera trabajo ajeno y secretos. Si una verificación falla o no puede ejecutarse, no ocultes el resultado ni declares el cambio listo: resuelve el problema o explica el bloqueo antes de cerrar.
- No hagas `git push` salvo que el usuario lo solicite explícitamente.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
