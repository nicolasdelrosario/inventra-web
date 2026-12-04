# Proposal

## Why

Crear o editar una orden envía todo el catálogo de variantes activas con la página. Cada selector abierto vuelve a renderizar esa lista, aunque la persona pueda identificar su partida con un SKU.

## What Changes

- Cargar proveedor y almacén con el formulario y buscar las variantes al abrir el selector. Mostrar hasta 20 coincidencias y priorizar el SKU exacto.
- Mantener visibles las referencias y el costo guardados de un borrador. Al elegir otra variante, usar su costo de catálogo como valor editable.
- Limitar el cambio a la lectura de opciones y a la selección de partidas. Los estados y las recepciones siguen el flujo vigente.

## Capabilities

### Modified Capabilities

- `ordenes-compra` acota la carga de opciones para crear y editar borradores.

## Impact

Servicio y API de compras, formularios de borrador y pruebas de servicio y navegador.
