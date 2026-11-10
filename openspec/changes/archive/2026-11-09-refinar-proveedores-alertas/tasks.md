# Tasks

## 1. Auditoría e implementación

- [x] 1.1 Auditar proveedores y alertas respecto de la portada y Hallmark, registrando hallazgos y límites.
- [x] 1.2 Adaptar presentación sin alterar consultas, permisos ni acciones.

## 2. Verificación

- [x] 2.1 Comprobar ambas vistas en móvil y escritorio, claro y oscuro, y controles pertinentes; registrar evidencia.
- [x] 2.2 Ejecutar detector Impeccable, lint, typecheck y build; registrar resultados y limitaciones.

### Auditoría y evidencia

- Se aplicó la jerarquía y los divisores de la portada y Hallmark; el menú por proveedor ahora tiene nombre accesible y alertas conserva un único landmark principal.
- Con datos y servidor aislados: dos vistas a 390 y 1440 px, claro y oscuro, ocho combinaciones sin desbordamiento global. Menú de proveedor y Escape comprobados; marcar alerta como leída funcionó, y al cambiar de empresa se mostró el estado vacío sin el producto de la primera empresa.
- `pnpm lint`, `pnpm typecheck`, `pnpm build` y `pnpm test` pasaron; 81 pruebas exitosas y 19 integraciones omitidas por servicios no configurados. Detector Impeccable `[]`; tras el último ajuste estructural se repitieron ESLint focalizado, typecheck y detector.
- No se comprobaron dispositivos físicos, todos los roles ni las demás condiciones de alertas; el estado de envío de lectura no tiene región viva explícita.

## Workflow follow-up

- Validar y archivar OpenSpec; revisar diff y crear commit acotado sin push.
