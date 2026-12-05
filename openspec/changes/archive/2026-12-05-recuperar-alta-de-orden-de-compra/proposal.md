## Why

Si se pierde la respuesta después de guardar una orden de compra, el formulario permite crear una segunda orden con las mismas partidas y otro número.

## What Changes

- Vincular los reintentos del alta con la empresa, el usuario y el borrador enviado.
- Conservar el borrador mientras falta la confirmación y abrir la orden original al confirmarlo.
- Añadir el registro de solicitudes de alta mediante una migración aditiva. La edición, el envío y la recepción conservan sus contratos.

## Capabilities

### Modified Capabilities

- `ordenes-compra` incorpora la recuperación de un alta con resultado pendiente.

## Impact

El formulario y la API reutilizan una clave de solicitud durante el reintento. Se verificará la migración en PostgreSQL local y se probará la pérdida de respuesta en el navegador.
