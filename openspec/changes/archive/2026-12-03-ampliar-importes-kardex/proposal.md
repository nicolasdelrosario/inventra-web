# Proposal

## Why

Un movimiento con cantidad y costo unitario válidos puede fallar si su importe total supera el límite de una columna de 32 bits. La consulta y la exportación también necesitan conservar cada céntimo cuando los importes superan la precisión de JavaScript.

## What Changes

- Registrar importes y saldos del kardex con precisión entera y conservar el valor de cada transferencia.
- Mostrar y exportar los importes exactos. Las lecturas serializables mantienen números para importes seguros y usan cadenas decimales para los mayores.
- Validar el costo unitario antes de guardar y mantener el formulario editable si el servidor rechaza una operación.

## Capabilities

### New Capabilities

### Modified Capabilities

- `kardex-e-historial` amplía el rango de los importes y define su representación exacta.
- `dashboard-y-reportes` conserva la precisión del total de valoración interna.
- `operaciones-inventario` valida el costo unitario y permite corregir un registro rechazado.

## Impact

El cambio afecta kardex, movimientos, resumen y exportación CSV. Se verificará en una base local desechable que una migración conserva los registros previos y admite una entrada, salida y transferencia con importes superiores al rango seguro de JavaScript. Se conservan la política de valoración vigente, las cantidades, el ámbito por empresa y los permisos. El despliegue y cualquier reconciliación histórica quedan fuera del alcance.
