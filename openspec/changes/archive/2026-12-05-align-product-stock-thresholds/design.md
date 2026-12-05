## Context

El catálogo y la base de datos ya representan un nivel sin configurar con cero. Las alertas de stock bajo comparan el mínimo positivo con el saldo físico total del producto.

## Decisions

- Aplicar la misma validación de rango al formulario y al esquema HTTP. Asociar el conflicto con el campo del máximo.
- Identificar qué representa cada nivel y mostrar los valores de cero con texto en la ficha.
- Permitir editar productos con máximo de cero. Si un producto ya tenía un rango invertido, corregirlo al guardar su próxima edición.
