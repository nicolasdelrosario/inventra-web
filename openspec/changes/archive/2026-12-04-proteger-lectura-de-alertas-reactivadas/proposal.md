# Proposal

## Why

Una alerta que vuelve a activarse conserva su identificador. Una pestaña abierta sobre la activación anterior puede marcar como leído el nuevo aviso sin haberlo mostrado.

## What Changes

- Vincular la lectura individual a la fecha de activación que muestra el aviso.
- Rechazar y actualizar la vista cuando la alerta se resolvió o se reactivó desde esa lectura.
- Mostrar la fecha de activación junto a cada aviso y conservar la lectura colectiva de alertas activas.

## Capabilities

### Modified Capabilities

- `alertas-inventario`: lectura individual asociada a una activación, con recuperación desde una pestaña desactualizada.

## Impact

Servicio, solicitud de lectura individual y presentación de alertas. Se conserva el esquema de persistencia y el alcance personal de las lecturas.
