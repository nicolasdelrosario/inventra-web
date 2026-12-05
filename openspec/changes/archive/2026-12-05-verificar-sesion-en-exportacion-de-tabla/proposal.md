## Why

La descarga de la página o selección puede usar filas de la vista anterior cuando cambia la empresa activa y aún no se ha actualizado la pestaña.

## What Changes

- Comprobar la sesión actual antes de entregar cualquiera de los CSV de una tabla.
- Conservar las filas del alcance elegido al iniciar la solicitud.
- Coordinar la espera y el reintento entre el menú de exportación y la barra de selección.

## Capabilities

### Modified Capabilities

- `filtros-y-exportacion` extiende la comprobación de sesión a la página y la selección.

## Impact

Cambian los controles de exportación de tablas. Los CSV conservan los formatos y alcances acordados y reutilizan el aviso de cambio de sesión.
