# Proposal

## Why

El resumen, los reportes y la reconciliación de alertas reducen algunas sumas a un entero PostgreSQL de 32 bits. Dos movimientos o existencias válidos en almacenes distintos pueden superar ese límite y hacer fallar la consulta.

## What Changes

- Conservar el total exacto en el Resumen, los reportes y el CSV. Mantener la comparación del stock total con el mínimo sin reducir el rango de la suma en PostgreSQL.
- Verificar movimientos y existencias grandes mediante los servicios de inventario y un tenant sintético.

## Capabilities

### Modified Capabilities

- `dashboard-y-reportes`: sumas de inventario válidas por encima del rango de una fila.

## Impact

Consultas de lectura y presentación. Continúan los límites de cantidades individuales, los filtros, el kardex y las reglas de stock bajo.
