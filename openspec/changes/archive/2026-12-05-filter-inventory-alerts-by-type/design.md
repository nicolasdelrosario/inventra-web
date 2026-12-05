## Context

La consulta actual calcula el total y las lecturas pendientes de la empresa antes de consultar la página. El estado de lectura se elige mediante enlaces que conservan el contexto en la URL.

## Decisions

- Usar el mismo formulario GET con selector nativo en las dos pantallas.
- Agrupar los conteos por tipo en la consulta de paginación. El filtro de lectura muestra los pendientes del tipo elegido y la campana conserva el total personal.
- Mantener el tipo al cambiar el modo de lectura o la página. Cambiar de tipo o modo de lectura vuelve a la primera página.
- Indicar el alcance de la lectura colectiva cuando se muestra un tipo específico.
