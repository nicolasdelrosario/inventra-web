## 1. Dirección y contexto

- [x] 1.1 Inicializar Impeccable con contexto de producto confirmado y registrar la dirección de referencia Coral, morado y shadcn; comprobar que el contexto no inventa características ni métricas.
- [x] 1.2 Revisar las cinco páginas actuales en navegador y documentar estados, tamaños y limitaciones antes de modificar; conservar seguridad y funcionalidad.

## 2. Implementación visual

- [x] 2.1 Adaptar login usando los componentes y tokens existentes; verificar visualmente jerarquía, foco, error y estado de espera en móvil y escritorio.
- [x] 2.2 Adaptar recuperación y restablecimiento al mismo lenguaje; verificar rutas, mensajes genéricos, protección del token y metadatos de indexación.
- [x] 2.3 Adaptar creación y selección de empresa y sustituir fotos de marcador; comprobar navegación y estados sin empresa y con empresas disponibles.

## 3. Verificación

- [x] 3.1 Revisar en navegador las cinco rutas en móvil y escritorio, incluidos foco de teclado, validación y ausencia de desbordamiento; registrar resultados y limitaciones.
- [x] 3.2 Ejecutar `tests/recovery-pages.test.ts`, `tests/proxy-session-routing.test.ts`, pruebas adicionales pertinentes, `pnpm lint` y `pnpm typecheck`; corregir o registrar fallos.
- [x] 3.3 Ejecutar el detector de Impeccable sobre los archivos modificados y validar OpenSpec; revisar diff, documentar resultados y archivar únicamente si todas las tareas están verificadas.

### Verificación del bloque de acceso y onboarding

- Las cinco rutas: revisión en navegador a 390 y 1440 px, claro y oscuro, sin desbordamiento horizontal. Se comprobaron foco y navegación por teclado.
- Recuperación/restablecimiento: respuestas genéricas y enlace vencido verificados con respuestas HTTP sintéticas; las pruebas conservan `noindex` y protección del token.
- Cuenta sin empresa y onboarding: login dirige a creación; la pantalla vacía de selección vuelve a creación; validaciones visibles y creación exitosa con una cuenta y base de datos PostgreSQL aisladas.
- Cuenta con varias empresas: lista, logos de reserva, etiquetas de rol, error de carga, espera de cambio y navegación al dashboard verificados con datos sintéticos; no se cambió la sesión ni la base de datos local del usuario.
- Verificación ejecutada: `pnpm lint`, `pnpm typecheck`, `pnpm build`, detector Impeccable sin hallazgos y `pnpm test` (81 pasaron, 19 omitidas por requerir servicios de integración configurados).
