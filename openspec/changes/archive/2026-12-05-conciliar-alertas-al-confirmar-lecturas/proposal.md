## Why

Si el inventario cambia con Notificaciones abierta, una lectura individual puede confirmar un aviso resuelto y la lectura colectiva puede omitir avisos que ya están vigentes.

## What Changes

- Actualizar las condiciones de inventario dentro de la transacción que registra una lectura.
- Mantener la confirmación colectiva asociada a las alertas activas de la empresa y actualizar la pantalla cuando un aviso individual haya cambiado.
- Acotar el cambio a las lecturas de Notificaciones y conservar las reglas de detección, el alcance por empresa y la lectura por usuario.

## Capabilities

### Modified Capabilities

- `alertas-inventario` incorpora la reconciliación en las dos acciones de lectura.

## Impact

Cambia el servicio de lecturas y el texto de confirmación colectiva. La verificación simulará cambios de inventario mientras la pantalla está abierta.
