## Context

El alta de lote ya guarda metadatos con saldo cero. La entrada obtiene opciones mediante una consulta de lotes y la recepción obtiene sus opciones desde el detalle de la orden.

## Decisions

- Reutilizar el alta con una posición fija y visible. La validación y los permisos se siguen aplicando en la ruta de lotes.
- Mantener separados los envíos de ambos formularios, conservar abierto el borrador y actualizar las opciones al regresar. La acción se mantiene disponible si ya existen lotes elegibles para poder registrar una partida nueva.
- Usar el resumen de producto, variante y almacén en la cabecera de la hoja. En una posición fija, el formulario solo pide número y fechas.
