## Why

La campana cuenta las alertas guardadas en la última reconciliación. Tras confirmar un movimiento o cambiar una condición de inventario, puede seguir mostrando un aviso resuelto hasta abrir otra pantalla.

## What Changes

- Reconciliar las alertas de la empresa activa antes de devolver el contador de la cabecera.
- Actualizar el contador después de confirmar movimientos, ajustes, transferencias, recepciones y cambios de productos o vencimientos que afectan alertas.
- Conservar la lectura personal de condiciones activas y reiniciarla al reactivar una condición resuelta.

## Capabilities

### Modified Capabilities

- `alertas-inventario` define cuándo debe reflejar el contador las condiciones vigentes.

## Impact

El cambio afecta el contador de la cabecera, su consulta y los guardados que pueden cambiar las condiciones. Mantiene los permisos, la transacción de inventario y las lecturas personales.
