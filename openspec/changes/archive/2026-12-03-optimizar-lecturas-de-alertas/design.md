## Context

La reconciliación actual reúne las condiciones y ejecuta un upsert por cada lote de 500 condiciones activas. Después, el panel recibe el listado completo y lo recorta en la aplicación.

## Goals / Non-Goals

- Evitar reescrituras cuando la condición sigue igual y mantener la actualización de cantidades, resolución y reaparición.
- Cargar una vista previa acotada con el conteo de la misma consulta y respetar el permiso de lectura.

## Decisions

- Comparar los datos persistidos con las condiciones observadas dentro de la transacción que ya serializa las reconciliaciones de cada empresa.
- Compartir la consulta del listado. El resumen agrega `count(*) over ()` y limita el resultado a cinco filas. Ordenar por fecha de activación e identificador.

## Risks / Trade-offs

- La base de datos aún debe contar todas las alertas activas para devolver una cifra exacta. La aplicación recibe el detalle de hasta cinco alertas.

## Verificación de volumen

Se crearon 650 productos de una empresa sintética con mínimo de una unidad y sin filas de stock. Se abrió el listado completo una vez para activar las alertas y se midió una segunda consulta con el mismo inventario. Se contaron las sentencias del cliente de PostgreSQL, incluidos `BEGIN` y `COMMIT`, y se comparó la versión `xmin` de cada fila de alerta.

| Comportamiento del panel | Sentencias | Detalles devueltos | Filas de alerta reescritas | Total |
| --- | ---: | ---: | ---: | ---: |
| Listado completo | 9 | 650 | 650 | 650 |
| Resumen acotado | 7 | 5 | 0 | 650 |
