## Why

La aceptación muestra un enlace inválido ante cualquier fallo de verificación, incluso si el servicio está temporalmente indisponible. Si hay otra cuenta activa, la ficha indica que se cierre sesión pero no ofrece una acción que conserve la invitación.

## What Changes

- Distinguir un enlace inválido de una verificación interrumpida y ofrecer un reintento.
- Permitir cambiar de cuenta desde la ficha y regresar a la misma invitación al iniciar sesión.
- Mostrar los fallos de aceptación en el formulario y mantener el borrador mientras se reintenta.

## Capabilities

### Modified Capabilities

- `flujos-cuenta-navegacion` incorpora la recuperación de la aceptación de invitaciones.

## Impact

Ficha pública de invitación y retorno desde el inicio de sesión. El servidor sigue determinando la vigencia del enlace, el rol y la cuenta que puede aceptarlo.
