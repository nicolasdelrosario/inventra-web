## Context

La secuencia identifica el orden de actualización de cada posición. La fecha guardada puede diferir de ese orden y es útil para buscar y revisar asientos por día.

## Decisions

- Compartir el criterio predeterminado entre el análisis de parámetros y la tabla. «Secuencia por posición» usará el mismo control de orden que las demás columnas.
- Agrupar por producto, variante y almacén cuando se solicite secuencia. Los asientos sin secuencia quedan al final de su posición.
- Aplicar las fechas registradas cuando se solicite «Fecha». La tabla y el exportador reutilizan la consulta autorizada y sus desempates.
