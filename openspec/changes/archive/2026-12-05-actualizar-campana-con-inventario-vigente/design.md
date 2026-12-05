## Context

La campana lee un contador separado. Las superficies de Alertas, Notificaciones y el dashboard ya reconcilian las condiciones con el inventario.

## Decisions

- Reusar la reconciliación existente en la consulta del contador. Contar bajo el mismo bloqueo por empresa y dentro de la misma transacción.
- Invalidar la consulta del contador después de confirmar una escritura que puede cambiar una alerta. Cancelar primero las peticiones anteriores de ese contador.
- Mantener la confirmación de inventario independiente de la consulta de la campana. La actualización visual se hace en segundo plano y la consulta usa los mismos permisos de lectura.

## Trade-offs

- La consulta de la campana revisa los candidatos de la empresa. Una reconciliación con condiciones idénticas conserva las filas y las lecturas.
