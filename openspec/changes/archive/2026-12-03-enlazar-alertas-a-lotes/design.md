## Context

El número de lote puede repetirse entre almacenes, productos o variantes. Las alertas ya tienen el identificador del lote, que se puede enviar como parámetro del listado existente.

## Goals / Non-Goals

- Usar una sola acción con un nombre visible que identifique el lote.
- Reutilizar la tabla de lotes, las acciones autorizadas y el control de lectura por empresa.

## Decisions

- Agregar `lotId` como filtro exacto en todos los modos de tabla y aplicar el mismo alcance al conteo. Validar el identificador antes de usarlo en PostgreSQL.
- Mostrar el enlace en el texto del vencimiento. Los enlaces de stock bajo siguen llevando al detalle del producto.
- Añadir una indicación de la vista filtrada y un enlace al listado completo. Usar el estado vacío de la tabla para un lote inválido, ausente o fuera de alcance.

## Risks / Trade-offs

- Un lote puede desaparecer después de que se abrió la alerta. El listado filtrado muestra un estado vacío con acceso al listado completo.
