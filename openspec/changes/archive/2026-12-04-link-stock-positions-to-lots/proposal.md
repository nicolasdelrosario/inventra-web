## Why

Control de stock indica que los lotes vigentes limitan el saldo transferible. Para investigar una posición, hoy hay que volver a escoger el producto y el almacén en Lotes, y el listado básico no muestra un filtro de variante.

## What Changes

- Añadir «Ver lotes» a las acciones de posiciones con seguimiento por lotes, también para roles de solo lectura que pueden consultar lotes.
- Abrir el listado con el producto, la variante y el almacén de esa posición y mantener ese alcance al filtrar, paginar o exportar.
- Mostrar el contexto y ofrecer acceso a la posición original y al listado completo.

## Capabilities

### New Capabilities

### Modified Capabilities

- `ciclo-lotes` define el acceso desde una posición de stock.

## Impact

El cambio afecta a Control de stock y al listado y CSV de Lotes. El cálculo de saldos y los registros de inventario quedan fuera de alcance.
