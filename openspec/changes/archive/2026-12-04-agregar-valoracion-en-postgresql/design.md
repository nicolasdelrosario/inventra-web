## Context

El dashboard cruza el stock con el asiento vigente por empresa, producto, variante, almacén y secuencia. La suma anterior cargaba todas las posiciones y usaba su saldo en céntimos, aunque el stock de la posición fuera cero.

## Decisions

- Agregar únicamente stock positivo. Determinar en la misma consulta si todas esas posiciones tienen un saldo de Kardex vigente, coincidente y con valor conocido.
- Usar la suma numérica exacta de PostgreSQL y transferirla como texto para obtener un entero arbitrario en la aplicación.
- Mostrar cero si no hay posiciones positivas. Explicar la falta de un total cuando hay costo desconocido o historial incompatible.

## Verification

En la empresa sintética de la prueba de volumen de alertas, la consulta de valoración pasó de devolver 1.201 posiciones a devolver una fila. Se mantuvo una consulta y el mismo estado incompleto.

La prueba de integración reprodujo un valor residual de 19 céntimos asociado a existencias agotadas y verificó que ahora aportan cero. Confirmó un total de 13.835.058.042.397.261.827 céntimos mediante tres posiciones con costos válidos. La verificación en navegador mostró el importe exacto y el estado incompleto a 320 y 1440 px.
