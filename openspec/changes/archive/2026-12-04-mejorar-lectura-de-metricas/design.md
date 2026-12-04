# Design

## Context

El resumen y el reporte de movimientos agrupan fechas en UTC. Kardex usa el calendario de Lima en su tabla. Los gráficos del resumen se dibujan encima de las tablas que contienen sus etiquetas. Las consultas independientes de actividad, existencias por almacén y valoración se encadenan después de los conteos iniciales.

## Decisions

- Presentar cada magnitud con una barra horizontal en su propia celda, junto a la cifra. Las columnas de entradas y salidas comparten escala y una marca mínima distingue los valores positivos de cero. El encabezado y la fila describen cada valor a las tecnologías de asistencia.
- Ordenar la comparación de almacenes por nombre y conservar las cantidades completas. Identificar el rango en UTC con los rótulos de día y los filtros del reporte.
- Consultar en paralelo las métricas autorizadas. Usar una subconsulta para contar los productos con stock bajo en la base de datos sin trasladar una fila por producto.
