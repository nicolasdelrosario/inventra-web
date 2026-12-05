# Proposal

## Why

Una baja de producto o lote puede confirmarse entre la lectura de condiciones de inventario y la escritura de sus avisos. En ese caso la referencia desaparecida puede abortar la reconciliación de toda la empresa.

## What Changes

- Confirmar y proteger las referencias de las condiciones que requieren escritura.
- Omitir las referencias retiradas y guardar el resto de la reconciliación en la misma transacción.

## Capabilities

### Modified Capabilities

- `alertas-inventario` especifica el resultado de una baja concurrente durante la reconciliación.

## Impact

Servicio de alertas y pruebas de integración con PostgreSQL. Los criterios de stock y vencimiento conservan su formato y alcance.
