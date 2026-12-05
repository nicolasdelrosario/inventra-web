## Context

El número de la orden se genera al crear el borrador. Se muestra en el listado y el detalle, y forma parte de las referencias de los movimientos de recepción.

## Goals / Non-Goals

- Generar números que se puedan comunicar y buscar con facilidad.
- Aislar la asignación del número por empresa, incluso con creaciones simultáneas.
- Mantener la consulta de los números y las referencias históricos.

## Decisions

- Guardar el último correlativo en una fila por empresa. La asignación usa un incremento atómico dentro de la transacción que crea la orden y las partidas.
- Usar el prefijo existente `PO-` y rellenar con ceros hasta un mínimo de seis dígitos.
- Inicializar el correlativo de cada empresa con su mayor referencia numérica existente si la tiene. Los números históricos basados en UUID conservan su valor.
- Ampliar la búsqueda para resolver números abreviados con prefijo. El filtro ordinario admite tanto números históricos como nombres de proveedores.

## Risks / Trade-offs

- Aplicar la migración aditiva antes de desplegar el servicio de creación.
- Las creaciones simultáneas de una misma empresa comparten el bloqueo de una fila durante la asignación del número.
