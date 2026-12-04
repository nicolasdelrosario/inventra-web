## 1. Implementación

- [x] 1.1 Devolver conflicto definitivo tras consultar la clave para una orden cerrada o una recepción que excede el saldo.
- [x] 1.2 Restaurar el formulario y mostrar el motivo del conflicto, con una clave nueva al volver a enviar.

## 2. Verificación

- [x] 2.1 Verificar con PostgreSQL que los conflictos de recepción dejan intacto el inventario y que una clave ya aplicada reproduce el resultado.
- [x] 2.2 Verificar en el navegador el reintento tras recargar, el conflicto editable y el siguiente envío, incluyendo una respuesta intermedia sin confirmación.
- [x] 2.3 Ejecutar `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` y validar OpenSpec.
