## Context

El diálogo calcula el producto cartesiano de los valores aun cuando algunas combinaciones ya tienen una variante. El SKU es único dentro de la empresa, pero puede cambiar y no identifica de forma fiable la combinación.

## Decisions

- Identificar las combinaciones por el conjunto de UUID de sus valores, independientemente del orden, el SKU y el estado de la variante.
- Obtener la vista previa bajo una instantánea de lectura de PostgreSQL al abrirla o actualizarla, con el permiso de crear variantes. Contar una sola vez las combinaciones existentes que siguen siendo válidas para la configuración actual y aplicar el límite antes de construir filas pendientes.
- Usar un indicador de generación de pendientes en la solicitud. Comprobarlo después de bloquear el producto, con la misma identidad de combinación que usa la vista previa. Rechazar la tanda completa si alguna combinación solicitada ya existe o dejó de corresponder a las opciones vigentes.
- Mantener localmente los SKU editados por combinación. Una actualización de la vista previa conserva los que aún corresponden a combinaciones pendientes y muestra el resto de la lista actual.

## Trade-offs

La comprobación de combinaciones existentes se aplica a la generación de pendientes. La creación individual y las tandas explícitas anteriores siguen pudiendo reutilizar una combinación con un SKU diferente.
