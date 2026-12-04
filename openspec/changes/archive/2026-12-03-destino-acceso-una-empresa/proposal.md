# Proposal

## Why

Una cuenta de solo lectura con una empresa recibe una sesión válida, pero el formulario abre Usuarios y el servidor devuelve a la persona al inicio de sesión. Se reprodujo en Chromium con una cuenta sintética y se confirmó que la misma sesión puede ver el Resumen.

## What Changes

- Abrir el Resumen al iniciar sesión con una sola empresa, independientemente del rol.
- Conservar el retorno a invitaciones y los recorridos de creación o selección de empresa.

## Capabilities

### Modified Capabilities

- `experiencia-acceso`: destino inicial accesible con una única membresía.

## Impact

Navegación después del inicio de sesión. Los permisos y la validación de la sesión en el servidor conservan su contrato.
