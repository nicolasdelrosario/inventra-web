## Context

La base de datos elimina en cascada una alerta cuando se retira su producto o lote. La interfaz ya actualiza Alertas o Notificaciones cuando la API devuelve un conflicto por una activación anterior.

## Decisions

- Usar el conflicto de lectura existente para una activación inactiva, sustituida o ausente. Consultar únicamente la empresa activa y dar la misma respuesta cuando un identificador esté ausente en ella, aunque corresponda a otra empresa.
- Mantener un bloqueo de clave sobre las alertas seleccionadas durante la escritura de lecturas. Si ya se está eliminando una alerta, esperar a que termine la eliminación y aplicar la regla de disponibilidad al guardar. La selección colectiva omite las filas que ya desaparecieron.
- Reutilizar la recuperación visual, la actualización del contador y la restauración de foco de las acciones actuales.

## Trade-offs

Una eliminación que coincide con una lectura puede esperar a que termine la operación que obtuvo primero el bloqueo de la alerta. El bloqueo dura hasta el fin de la transacción de lectura.
