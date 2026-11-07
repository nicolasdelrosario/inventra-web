## 1. Almacenamiento y seguridad

- [x] 1.1 Configurar almacenamiento privado compatible con S3 sin publicar credenciales; verificar que los objetos no sean accesibles públicamente.
  Verificado con MinIO local desechable: el acceso anónimo al objeto respondió 403 y el adaptador autenticado completó carga, descarga y eliminación. La política del bucket de despliegue real no se ha verificado.

## 2. Asociación y ciclo de archivo

- [x] 2.1 Diseñar metadatos y asociación a productos, proveedores, movimientos y órdenes con empresa propietaria verificable; verificar integridad referencial/tenant para cada tipo.
- [x] 2.2 Verificar localmente que el cuerpo multipart se limita aunque falte o mienta `Content-Length`, y que la validación acepta solo PDF/PNG/JPEG con firma válida hasta 10 MB. `node --import tsx --test tests/attachment-validation.test.ts tests/attachment-multipart.test.ts`: 4 aprobadas, 0 fallidas.
- [x] 2.5 Verificar con PostgreSQL desechable y storage S3 simulado que fallos de carga/persistencia no dejan objetos parciales ni metadatos huérfanos. `tests/attachments.integration.test.ts`: 1 aprobada, 0 fallidas.
- [x] 2.4 Conservar tombstones de cleanup tras DELETE exitoso, reintentarlos periódicamente con backoff ante fallos, aplicar fencing por generación monotónica `attempts` para evitar escrituras de workers vencidos aun con timestamps idénticos, impedir overflow integer y publicación `ready` tras desaparecer `pending`; probar PUT tardío/idempotencia/concurrencia/lease vencido en PostgreSQL desechable.
- [x] 2.3 Implementar listado, descarga privada y eliminación con permiso de lectura/escritura de la entidad y tenant; verificar denegaciones sin revelar contenido ni ubicación.

## 3. Verificación

- [x] 3.1 Añadir pruebas para asociación por cada entidad, validación, cleanup, permisos y descargas; ejecutar `pnpm lint`, `pnpm typecheck` y el runner configurado `pnpm test`.
- [ ] 3.2 Verificar en despliegue un supervisor permanente del worker y acceso S3 a buckets históricos; no purgar jobs ni reciclar keys. El reintento a 24 horas es solo cadencia: el borrado es eventual y sin plazo garantizado; S3 versionado puede conservar versiones previas tras `DeleteObject`.
- [x] 3.3 Verificar localmente la recuperación del worker real tras `SIGKILL`, preservación de tombstones y cierre limpio por `SIGTERM`. `tests/attachment-worker.integration.test.ts` en PostgreSQL 16: 1 aprobada, 0 fallidas.
