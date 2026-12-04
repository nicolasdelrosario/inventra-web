## 1. Servicio y formularios

- [x] 1.1 Consultar lotes elegibles y reutilizar las validaciones de movimientos.
- [x] 1.2 Distinguir los rechazos confirmados de una recepción pendiente de confirmación.
- [x] 1.3 Conservar el reintento en la pestaña y mostrar la recuperación en la orden.
- [x] 1.4 Mantener el borrador ante errores y abrir la orden creada.
- [x] 1.5 Asignar a cada movimiento de recepción una referencia propia que conserve el número de la orden.

## 2. Verificación

- [x] 2.1 Probar rechazo, recarga, reintento idempotente y lotes en PostgreSQL y navegador local.
- [x] 2.2 Ejecutar comprobaciones del proyecto y archivar el cambio.

PostgreSQL registró dos recepciones de una orden con referencias distintas y conservó las cantidades de stock, lotes y kardex al reintentar. Con la compilación de producción local se simuló una respuesta perdida después de guardar y se confirmó el mismo movimiento al volver a abrir la orden. También se verificaron la corrección de errores, la creación del borrador y el caso sin lotes disponibles. Pasaron lint, el chequeo de tipos, las pruebas y la compilación.
