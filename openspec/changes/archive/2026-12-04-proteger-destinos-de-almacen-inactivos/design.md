# Design

## Decisions

- Comprobar el estado del almacén destino en la transacción de registro. Las lecturas con bloqueo compartido ordenan la desactivación respecto de los movimientos y los borradores.
- Mantener la consulta general de almacenes para filtros, historial, salidas y transferencias de retiro. Los selectores identifican los almacenes inactivos y los deshabilitan únicamente como destino de nuevas operaciones.
- Las recepciones confirmadas contra una orden enviada y los ajustes de conteo son operaciones internas con sus propias validaciones. Ambos conservan su destino cuando corresponde a la ubicación registrada. La interfaz que registra entradas o transferencias nuevas exige un destino activo.
- Si el destino se desactiva durante la edición, la API identifica el conflicto y la interfaz lo muestra junto al destino. La interfaz actualiza el estado consultado, mantiene las cantidades y pide un almacén activo. El resumen de la orden conserva la ubicación asignada.

## Migration Plan

Aplicar el servicio y los formularios juntos. El cambio usa el estado de almacén existente.
