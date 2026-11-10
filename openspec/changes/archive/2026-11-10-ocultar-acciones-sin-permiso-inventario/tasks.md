# Tasks

## 1. Acciones según rol

- [x] 1.1 Pasar permisos efectivos SSR a las tablas de stock y lotes y filtrar columnas/toolbars por acción.
- [x] 1.2 Probar viewer, clerk y admin en datos aislados; verificar lecturas y visibilidad de cada acción.
- [x] 1.3 Revisar los controladores: ajuste/transferencia y CRUD de lotes conservan `requirePermission`; no se cambió el servidor.

## 2. Verificación

- [x] 2.1 Ejecutar suite de pruebas, lint focalizado, typecheck y build.

## Evidencia QA aislado

- Viewer: stock/lotes mostraron dos filas pero ningún trigger/columna de acciones ni controles de escritura; Kardex redirigió a iniciar sesión por carecer de `READ_KARDEX`.
- Clerk: stock mostró solo `Transferir` (no `Ajustar`); lotes mostró solo `Editar` (no crear/eliminar). Esto coincide con los permisos definidos.
- Admin autenticó y consultó las tres rutas; el seed aislado incluyó admin en dos tenants y viewer/clerk en el tenant principal.
- No se enviaron mutaciones HTTP; la autorización del servidor se conservó y se revisaron sus `requirePermission` existentes.

## Workflow follow-up

- Sincronizar delta, validar y archivar OpenSpec; revisar diff y crear commit acotado sin push.
