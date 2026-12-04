# Design

## Context

La recepción comprueba la clave de idempotencia bajo el bloqueo de la orden. Si la recepción ya se registró, devuelve el resultado persistido. El servicio de movimientos identifica un lote por empresa, variante y almacén. El identificador y esa posición se fijan al crear el lote.

## Decisions

- Identificar con un error de dominio el lote que ya no se puede resolver. Convertir ese error en un `409` desde la recepción, después de comprobar el resultado de la clave ya enviada.
- Reutilizar el flujo de corrección de conflictos de la interfaz. Al actualizar la orden, el formulario conserva las cantidades cargadas y solicita un lote elegible cuando el anterior dejó de estar disponible.
