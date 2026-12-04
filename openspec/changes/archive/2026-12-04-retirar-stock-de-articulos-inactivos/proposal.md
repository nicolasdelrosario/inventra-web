# Proposal

## Why

Los productos y variantes desactivados conservan sus existencias, pero los selectores dejan de mostrarlos. Esto impide encontrar por SKU el saldo que se necesita retirar y oculta la identidad de una posición seleccionada desde Stock.

## What Changes

- Buscar productos y variantes con saldo físico en el almacén origen al registrar salidas y transferencias, con una etiqueta de estado para los artículos inactivos.
- Mantener visible la partida ya elegida al cambiar el almacén y permitir ajustar una posición existente desde el listado de stock.
- Exigir un producto y una variante activos para entradas manuales de compra o devolución. Los ajustes de conteo y las recepciones de órdenes enviadas conservan sus validaciones específicas.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` distingue la selección de catálogo para entrada y retiro de existencias.

## Impact

Opciones de catálogo, registro de movimientos, hojas de traslado y ajuste, y controles de estado de productos y variantes.
