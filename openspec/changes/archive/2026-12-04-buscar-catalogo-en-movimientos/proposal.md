# Proposal

## Why

La hoja de movimientos descarga todos los productos activos y muestra solo nombres. Cuando el catálogo crece o la persona tiene a mano el SKU de una variante, encontrar la partida correcta requiere consultar el catálogo por separado.

## What Changes

- Consultar sugerencias de productos por nombre, SKU propio o SKU de una variante activa, con hasta 20 productos por consulta.
- Buscar las variantes del producto seleccionado por nombre o SKU y mostrar ambos datos en las opciones.
- Mantener los controles de producto y variante separados, con mensajes de búsqueda vacía y reintento. El alcance se limita a la selección en la hoja de movimientos.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` incorpora la búsqueda de productos y variantes al preparar un movimiento.

## Impact

Consulta autenticada en el módulo de productos, selectores de la hoja de movimientos y pruebas de integración y navegador.
