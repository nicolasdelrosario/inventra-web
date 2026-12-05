## Why

Si el servidor guarda la primera empresa y la respuesta se pierde, un segundo envío del formulario crea otra empresa. Dos pestañas pueden provocar el mismo problema.

## What Changes

- Usar una operación de alta inicial que compruebe si la cuenta ya tiene una empresa disponible dentro de la transacción de creación.
- Al detectar una membresía activa, retomar la selección de empresa. Solo la solicitud que crea la empresa registra el alta y su auditoría.
- Conservar la operación general de creación y las empresas históricas.

## Capabilities

### Modified Capabilities

- `experiencia-acceso` incorpora la recuperación tras una respuesta perdida y los envíos simultáneos del alta.

## Impact

El formulario usa una ruta de alta inicial. La verificación cubrirá el servicio con solicitudes simultáneas y el navegador con una respuesta interrumpida después de guardar.
