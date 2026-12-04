# Proposal

## Why

Una alerta de stock bajo muestra el saldo global del producto y enlaza con su ficha de catálogo. Para revisar qué variantes y almacenes componen ese saldo, hoy hay que abrir Control de stock y buscar el producto manualmente.

## What Changes

- Añadir en las alertas de stock bajo un acceso directo a las posiciones del producto de la empresa activa.
- Identificar el producto en Control de stock y conservar el alcance del enlace al cambiar filtros, paginar o exportar.
- Ofrecer una acción para volver al listado general de stock y conservar el enlace a la ficha del producto.

## Capabilities

### Modified Capabilities

- `alertas-inventario` incorpora la navegación desde la alerta de stock bajo al conjunto de posiciones del producto.

## Impact

El cambio se limita a la lista compartida de alertas y al listado de stock. La aceptación cubre productos con posiciones en varios almacenes, empresas distintas y enlaces a productos sin posiciones.
