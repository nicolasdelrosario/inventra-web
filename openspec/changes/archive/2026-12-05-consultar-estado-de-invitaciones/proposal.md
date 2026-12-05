## Why

Usuarios permite enviar invitaciones, pero el administrador no puede consultar su estado después del envío. El formulario muestra los fallos en un aviso temporal y ofrece el botón a perfiles que no pueden enviar.

## What Changes

- Añadir una vista de invitaciones con correo, rol, estado y fecha, paginada dentro de la empresa activa.
- Mostrar el control de envío y la consulta solo a quienes pueden invitar fuera de la demo.
- Mostrar fallos de envío en la hoja y conservar correo y rol para reintentar. Tras confirmar el envío, abrir la primera página de invitaciones.

## Capabilities

### Modified Capabilities

- `flujos-cuenta-navegacion` incorpora seguimiento y recuperación del envío de invitaciones.

## Impact

Página de Usuarios, consulta de invitaciones y formulario de envío. Se reutilizan las reglas de creación y aceptación vigentes.
