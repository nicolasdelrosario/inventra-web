## Why

El formulario de acceso puede tomar una respuesta incompleta como inicio de sesión y limpiar los datos antes de comprobar la cookie activa. El botón puede perder el foco al deshabilitarse durante la espera.

## What Changes

- Confirmar la identidad y el estado de sesión antes de limpiar el formulario o navegar.
- Mantener el foco durante el envío y permitir un reintento inmediato después de un fallo.

## Capabilities

### New Capabilities

### Modified Capabilities

- `experiencia-acceso` amplía la confirmación y recuperación del inicio de sesión.

## Impact

Formulario de acceso y verificación del resultado. Los contratos de cookies, destinos y autenticación se rigen por sus requisitos existentes.
