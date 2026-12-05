# Proposal

## Why

La ficha consulta los datos del producto, sus etiquetas, los campos personalizados y los saldos en lecturas separadas. Si se confirma una edición mientras carga, puede mostrar datos de momentos distintos.

## What Changes

- Leer la cabecera, los datos del producto y los saldos autorizados en una sola instantánea.
- Mantener los permisos de acceso a los saldos y las tablas de la ficha.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` define la consistencia de la lectura de la ficha de producto durante cambios concurrentes.

## Impact

Consulta del producto, agregado de stock y zona de cabecera e información de la ficha. Las reglas de cálculo de existencias y el alcance por empresa se conservan.
