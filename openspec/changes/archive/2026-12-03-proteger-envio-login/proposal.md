# Proposal

## Why

Antes de que el formulario de inicio de sesión sea interactivo, el envío nativo puede incluir las credenciales en la URL. Una respuesta de autenticación fallida también puede interrumpir la interacción al rechazar la promesa del formulario.

## What Changes

- Usar POST en el formulario y habilitar su envío cuando React pueda procesarlo.
- Mostrar un mensaje accesible al rechazar las credenciales y permitir corregirlas y reintentar.

## Capabilities

### New Capabilities

### Modified Capabilities

- `experiencia-acceso` define el envío seguro y el reintento de inicio de sesión.

## Impact

Formulario público de inicio de sesión y prueba en navegador con datos ficticios. Se conservan el servicio de autenticación, los límites de intentos, la emisión de cookies y los destinos existentes.
