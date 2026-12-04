# Design

## Context

El servicio reconcilia alertas por empresa al abrir el dashboard, Alertas o Notificaciones. La lectura individual se guarda en una tabla asociada a la alerta y al usuario. La cabecera persiste durante la navegación.

## Decisions

- Consultar el conteo de alertas activas sin leer con el mismo alcance de datos del listado. Mantener en React Query una clave por empresa y usuario para que la cabecera reciba los cambios después de la reconciliación y de las acciones de lectura.
- Insertar las lecturas del conjunto activo en una operación idempotente. Usar el mismo bloqueo transaccional por empresa de la reconciliación para ordenar las escrituras de lectura con las reactivaciones.
- Mostrar la acción colectiva en la lista completa de Notificaciones. Asociar a la campana un nombre accesible que incluya la cifra exacta.

## Risks / Trade-offs

El contador se basa en la última reconciliación de la empresa. Las tres superficies de alertas actualizan ese estado. La cabecera consulta el resultado sin ejecutar una reconciliación adicional.
