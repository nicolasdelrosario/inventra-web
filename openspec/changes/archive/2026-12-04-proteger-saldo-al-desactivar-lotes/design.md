## Context

La edición del producto y el registro de movimientos toman un bloqueo sobre la misma fila del producto. La recepción llama al servicio de movimientos después de buscar un resultado para su clave de idempotencia.

## Decisions

- Comprobar el saldo positivo de cada lote durante la validación de la transición y mantener la conciliación por variante y almacén. El conflicto se devuelve antes de la primera escritura.
- Comparar el seguimiento actual con el lote enviado en entradas, dentro del bloqueo existente. Las salidas explícitas conservan las comprobaciones actuales de integridad y saldo para datos históricos.
- Usar el conflicto recuperable en recepciones para liberar una solicitud rechazada, recuperar su cantidad y reflejar la nueva configuración. En movimientos, refrescar las opciones de producto tras un rechazo y retirar el lote obsoleto del formulario cuando el servidor confirme que dejó de usar lotes.
- Actualizar el validador del lote al ocultar el campo de la entrada. El formulario conserva la última validación registrada de un campo desmontado.
