# Design

## Decisions

- Mantener el resultado de PostgreSQL en su rango agregado. Usar números para enteros representables con precisión en JavaScript y texto decimal para conservar cualquier total superior a ese rango. Ajustar solo el cálculo visual de barras del dashboard a `Number`.
- Para alertas basta el valor numérico: la comparación con un mínimo de 32 bits es exacta dentro de ese rango, y cualquier valor superior queda por encima de cualquier mínimo válido. Solo los valores por debajo del mínimo se guardan como alerta de stock bajo.
- Usar dos entradas de 2 000 000 000 unidades en almacenes distintos en la integración existente. Verificar que las consultas, el HTML y el CSV conservan 4 000 000 000 unidades, y que el producto no genera una alerta de stock bajo.
