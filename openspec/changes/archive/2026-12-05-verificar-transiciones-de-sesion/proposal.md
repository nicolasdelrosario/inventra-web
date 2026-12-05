## Why

El cambio de empresa y el cierre de sesión confían en la respuesta de la operación sin consultar la sesión que quedó activa. Una respuesta incompleta o una cookie no aplicada puede provocar una redirección que no corresponde al resultado.

## What Changes

- Verificar la confirmación y la sesión actual al cambiar de empresa o cerrar sesión.
- Conservar el foco en la empresa elegida durante la activación y asociar el aviso si debe reintentarse.

## Capabilities

### New Capabilities

### Modified Capabilities

- `acceso-y-membresias` amplía la verificación de transiciones de sesión.

## Impact

Selector de empresas, activación inicial, cierre de sesión y respuesta de cambio de empresa. La emisión de cookies, las autorizaciones y los permisos siguen los requisitos existentes.
