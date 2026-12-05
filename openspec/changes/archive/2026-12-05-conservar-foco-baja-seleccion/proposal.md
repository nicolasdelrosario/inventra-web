# Proposal

## Why

La acción de eliminar pierde el foco de teclado mientras espera al servidor. Un rechazo que permite volver a revisar la selección necesita un aviso enfocado y una ruta clara de regreso a la tabla.

## What Changes

- Conservar el foco durante el envío y evitar confirmaciones repetidas.
- Enfocar el aviso si hay un rechazo. Cuando corresponda revisar las filas disponibles, enfocar «Actualizar lista».
- Conservar las marcas al usar Escape dentro del diálogo.

## Capabilities

### Modified Capabilities

- `filtros-y-exportacion` cubre el foco y el teclado para confirmar y recuperar la eliminación de una selección.

## Impact

Diálogo compartido de eliminación, barra de selección y pruebas en navegador. Cada servicio conserva su autorización y reglas de baja.
