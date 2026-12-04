## Decisions

- Sumar los saldos exactos de las posiciones de todas las variantes y almacenes autorizados para ese producto. Reutilizar la disponibilidad por posición, que ya descuenta reservas y limita lotes vencidos.
- Mostrar Existencias antes de los metadatos, con divisores y botones de texto del sistema visual. Leer sus cantidades en servidor solo si el rol tiene permiso de stock.
- Usar un parámetro de alcance de producto en el Kardex, independiente de los filtros de tabla. Aplicarlo a la consulta compartida de tabla y exportación.
- Consultar solo el nombre del producto para identificar su alcance en las vistas enlazadas, incluidos productos inactivos con inventario o historial. Identificadores ajenos, inexistentes o inválidos obtienen un estado vacío.
