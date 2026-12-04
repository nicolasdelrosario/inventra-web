## Context

La reconciliación usa tres lecturas dentro de un bloqueo por empresa. Filtrar los productos, lotes y antecedentes en PostgreSQL reduce el trabajo de la aplicación con la misma secuencia de lecturas y escrituras.

## Decisions

- Comparar la suma de stock con el mínimo en la agrupación por producto. Reutilizar la misma selección para contar productos con stock bajo en el dashboard.
- Usar como extremo superior exclusivo la medianoche UTC del día 31 a partir de la fecha civil de Lima. El límite incluye todas las horas de los lotes fechados en el día 30 y conserva la clasificación ya usada en la aplicación.
- Leer antecedentes que estén activos o cuya clave esté en el conjunto de condiciones observadas. Conservar todas las alertas almacenadas y resetear las lecturas de las que se reactivan.

## Verification

La medición se hizo en PostgreSQL desechable con una empresa, 1.204 productos activos con mínimo de una unidad, 2.404 lotes con saldo y 3.600 alertas resueltas. Tres productos no tenían existencias. De los lotes, 2.400 vencían después de la ventana y cuatro se ubicaron en los bordes de la clasificación. Se fijó el reloj al 4 de diciembre de 2026 a las 04:59:59.999 UTC, cuando aún era 3 de diciembre en Lima.

Se observó el número de filas que devolvió cada consulta a la aplicación durante una reconciliación estable, después de materializar las alertas.

| Lectura | Antes | Después |
| --- | ---: | ---: |
| Productos | 1.204 | 3 |
| Lotes | 2.404 | 3 |
| Antecedentes | 3.606 | 6 |
| **Total** | **7.214** | **12** |

Ambas ejecuciones usaron seis comandos de PostgreSQL, incluidos el inicio y cierre de la transacción y el bloqueo. Se conservaron las seis alertas activas y los 3.600 antecedentes resueltos.
