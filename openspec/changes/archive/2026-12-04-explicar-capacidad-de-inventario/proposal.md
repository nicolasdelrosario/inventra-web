# Proposal

## Why

Una cantidad válida para una partida puede desbordar el saldo de destino al sumarla a las existencias. Actualmente el límite se detecta al escribir en PostgreSQL y la interfaz recibe un error interno que dificulta corregir la operación.

## What Changes

- Comprobar la entrada total por posición con el saldo bloqueado, incluidas varias partidas para la misma variante.
- Devolver un conflicto con la variante, el almacén y las unidades adicionales que caben. Identificar el lote si su saldo también impide la operación.
- Conservar las existencias, los lotes, el Kardex y las recepciones cuando se rechaza toda la operación. Permitir corregir las cantidades en los formularios existentes.

## Capabilities

### Modified Capabilities

- `operaciones-inventario`: límite recuperable de entradas y transferencias, incluidas las recepciones.

## Impact

Esquema de cantidades, servicio compartido de movimientos y verificación de recepción. El tipo de las columnas y los datos existentes se conservan.
