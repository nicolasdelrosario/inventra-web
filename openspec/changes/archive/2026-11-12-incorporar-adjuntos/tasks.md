## 1. Retirada de escritura

- [x] 1.1 Quitar controles de carga y borrado de adjuntos y el selector de archivo del logo.
- [x] 1.2 Retirar rutas POST/DELETE, validación multipart, operaciones S3 de escritura, permisos y worker de limpieza.
- [x] 1.3 Conservar el listado y la descarga con autorización por tenant, así como el esquema y la configuración necesaria para datos históricos.

## 2. Verificación

- [x] 2.1 Añadir o actualizar pruebas para confirmar lecturas autorizadas, denegación entre tenants, rutas de escritura inexistentes y preservación de metadatos.
- [x] 2.2 Ejecutar pruebas focalizadas, `pnpm lint`, `pnpm typecheck`, `pnpm build` y validar OpenSpec.
- [x] 2.3 Revisar el diff para asegurar que no se modifican datos, esquema, migraciones ni cambios ajenos.
