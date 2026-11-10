# Proposal

## Why

La auditoría con rol visor encontró acciones de ajuste y transferencia de stock aunque el rol no tiene esos permisos; los endpoints las deniegan, pero la interfaz ofrece acciones imposibles.

## What Changes

- Mostrar acciones de ajuste, transferencia y edición de lotes solo cuando la sesión tiene el permiso correspondiente.
- Mantener lectura, exportación permitida y autorización de servidor sin cambios.
- Aceptación: el visor puede leer stock y lotes, no ve acciones de escritura y no puede abrir sus formularios; clerk y admin ven solo las acciones permitidas por su matriz.
- Fuera de alcance: cambiar roles, permisos de servidor o lógica de mutación.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `experiencia-global`: affordances visibles coherentes con permisos vigentes.

## Impact

- Columnas y toolbars de stock y lotes; rutas SSR pasarán capacidades explícitas a componentes cliente. Sin cambios API ni migraciones.
