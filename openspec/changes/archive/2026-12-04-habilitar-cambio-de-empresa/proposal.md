# Proposal

## Why

Quien trabaja en varias empresas puede elegir una al iniciar sesión, pero el menú de cuenta carece de una forma de volver al selector.

## What Changes

- Añadir «Cambiar de empresa» al menú de cuenta cuando haya otra membresía activa en una empresa activa.
- Marcar la empresa actual, mostrar los roles en español y permitir volver al Resumen desde el selector.
- Abrir el Resumen en un documento nuevo tras confirmar el cambio. Si falla la activación, conservar el selector con un error que permita reintentar.

## Capabilities

### Modified Capabilities

- `experiencia-acceso` amplía la selección de empresa a sesiones que ya tienen una empresa activa.

## Impact

Menú de cuenta, enrutamiento y selector de empresa. El alcance excluye la sincronización explícita de otras pestañas, la creación de empresas y los cambios en membresías o permisos.
