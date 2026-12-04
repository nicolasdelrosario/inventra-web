# Proposal

## Why

Cuando una cuenta con una sesión válida abre una sección restringida, varias páginas muestran el inicio de sesión. Esto oculta el motivo de la denegación y anima a introducir de nuevo credenciales que siguen vigentes.

## What Changes

- Mostrar un estado de acceso restringido dentro del espacio vigente, con navegación al Resumen.
- Aplicarlo en el guard compartido de páginas y en Auditoría. Conservar la entrada habitual cuando falta una sesión válida y los estados de error de las llamadas HTTP de API.

## Capabilities

### Modified Capabilities

- `acceso-y-membresias`: experiencia de una sesión válida sin permiso de página.

## Impact

Guard de sesión SSR y página de aviso del dashboard. Se mantiene la matriz de permisos y el alcance de empresa.
