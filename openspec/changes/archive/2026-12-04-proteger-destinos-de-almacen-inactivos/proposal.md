# Proposal

## Why

La edición de almacenes afirma que los inactivos desaparecen del inventario. Sin embargo, los formularios de movimientos todavía los ofrecen como destino y el servidor acepta entradas y transferencias hacia ellos. Compras ofrece opciones activas pero acepta un destino inactivo al guardar o enviar un borrador.

## What Changes

- Exigir un destino activo para registrar entradas y transferencias nuevas y para crear, editar o enviar borradores de compra.
- Identificar los almacenes inactivos en los controles relacionados y conservar el borrador si el destino cambia de estado.
- Conservar las consultas históricas, la posibilidad de retirar stock y registrar ajustes de conteo, y las recepciones de órdenes ya enviadas.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` exige destinos activos para nuevas entradas y transferencias.
- `ordenes-compra` exige destinos activos mientras se prepara el borrador.

## Impact

Servicios de inventario y compras, formularios operativos, edición de almacenes y pruebas de integración y navegador.
