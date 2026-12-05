# Proposal

## Why

El sidebar de escritorio vuelve a abrirse al recargar el panel aunque el navegador ya guarda la elección de la persona.

## What Changes

- Leer la preferencia guardada al renderizar el panel protegido y aplicarla desde el primer render.
- Comprobar en navegador que el sidebar conserva ambos estados tras recargar y que la navegación móvil se abre bajo demanda.

## Capabilities

### New Capabilities

### Modified Capabilities

- `experiencia-global` especifica la restauración de la navegación de escritorio.

## Impact

El alcance comprende la preferencia visual de la navegación. La sesión, los permisos y el contenido de las rutas quedan fuera de alcance.
