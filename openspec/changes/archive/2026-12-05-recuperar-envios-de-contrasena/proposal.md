## Why

El restablecimiento presenta un enlace caducado cuando falla el servidor o se rechaza la contraseña. También puede confundir una respuesta HTTP exitosa con un cambio de contraseña confirmado.

## What Changes

- Distinguir una contraseña rechazada, un enlace inválido y una respuesta temporal o inesperada.
- Aplicar la longitud mínima de la contraseña después de recortar los espacios de los extremos.
- Verificar la confirmación del servidor antes de cerrar el formulario de restablecimiento.
- Conservar el foco durante la solicitud de correo y el restablecimiento, y evitar envíos simultáneos.

## Capabilities

### New Capabilities

### Modified Capabilities

- `recuperacion-contrasena` incorpora los estados recuperables del formulario.

## Impact

Formularios de recuperación y confirmación del endpoint web de restablecimiento. La vigencia del enlace, los límites y la respuesta genérica de solicitud pertenecen a los requisitos existentes.
