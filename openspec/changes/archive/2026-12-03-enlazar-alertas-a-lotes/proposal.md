## Why

Una alerta por vencimiento lleva al listado general de lotes. El operador debe buscar de nuevo el lote y puede confundirlo con otro que tenga el mismo número en otro almacén.

## What Changes

- Enlazar el número de lote visible en cada alerta de vencimiento con una vista del listado filtrada por el identificador exacto.
- Mostrar el alcance del listado y ofrecer acceso a todos los lotes de la empresa desde la vista filtrada.
- Verificar en el navegador que el enlace lleva al lote de la alerta aun cuando hay un lote homónimo. Verificar que un identificador inválido o ajeno devuelve una lista vacía.

## Capabilities

### Modified Capabilities

- `alertas-inventario` incorpora el acceso al lote correcto desde las superficies de alertas.

## Impact

El cambio abarca el componente de alertas y la consulta del listado de lotes. El esquema, los contratos de API y las operaciones sobre existencias quedan fuera del alcance.
