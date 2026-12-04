# Design

## Decisiones

- Usar la relación de movimiento ya limitada por empresa para mostrar la referencia y para construir el enlace. Ofrecer un enlace con nombre propio cuando el movimiento carezca de referencia, respetando el permiso de lectura.
- Colocar la referencia al inicio de la tabla, identificar el filtro con un nombre accesible, usar el valor almacenado al exportar y añadir la acción de Kardex a la cabecera del detalle. Las referencias largas se ajustan al ancho disponible en ambas vistas.
- Validar los identificadores antes de consultar. Aplicar conjuntamente el ámbito por movimiento, el ámbito por lote y los filtros de la vista, manteniendo el orden y el conteo de los asientos.
