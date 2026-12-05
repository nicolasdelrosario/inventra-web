## Context

El resumen agrupa las cantidades de partidas. El reporte muestra los asientos registrados por posición y lote. Usar las mismas filas de inventario en la comparación permite rastrear la cifra hasta los registros correspondientes, incluso con datos históricos incompletos.

## Decisions

- Reutilizar la consulta de filas de movimientos para agrupar el día UTC y el tipo del resumen. La tabla y el CSV aplican a esas filas el mismo filtro opcional de tipo.
- Usar la cifra de cada celda como enlace cuando es positiva y se puede abrir Reportes. Mostrar el mismo texto, cifra y barra a quienes solo pueden leer movimientos.
- Mantener el tipo como un campo del formulario de reportes. Se muestra solo en Movimientos y se conserva al cambiar de tipo de reporte antes de aplicar el formulario.
