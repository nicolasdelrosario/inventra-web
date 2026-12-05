# Proposal

## Why

Las hojas de alta y edición de proveedores presentan los errores de guardado mediante un aviso temporal. El mensaje puede desaparecer mientras la persona busca el origen del rechazo en el formulario.

## What Changes

- Mostrar el error de guardado junto a las acciones de la hoja y mover el foco al mensaje.
- Conservar los datos escritos y mantener la validación en cada campo.
- Identificar una interrupción de red como un guardado pendiente de confirmar.

## Capabilities

### Modified Capabilities

- `proveedores` cubre los errores de guardado en las hojas de alta y edición.

## Impact

Formularios y mutaciones del cliente de proveedores y verificación en navegador. La API conserva las reglas de escritura y autorización.
