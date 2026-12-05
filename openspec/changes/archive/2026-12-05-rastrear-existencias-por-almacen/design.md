## Context

Cada fila de stock corresponde a una variante, un producto y un almacén. El reporte Por almacén ya permite abrir las posiciones individuales desde sus filas.

## Decisions

- Reutilizar las uniones de producto, variante y almacén entre el reporte y el resumen. La cantidad física positiva determina la pertenencia, aunque parte del saldo esté reservado o vencido.
- Identificar el almacén por su ID y mostrar su nombre en el enlace de la cifra y en el resultado filtrado.
- Mantener el selector «Saldo» junto a los filtros existentes en las vistas por posición. Las personas que puedan leer la comparación y carezcan de permiso para ver reportes seguirán viendo las cifras y barras.
