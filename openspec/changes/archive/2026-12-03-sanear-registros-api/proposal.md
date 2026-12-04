# Proposal

## Why

El manejador compartido registra el objeto completo al rechazar una petición. Se observó que la excepción de validación de Elysia contiene el cuerpo recibido, que puede incluir datos de cuenta.

## What Changes

- Registrar fallos internos con el código de error, el método y la ruta registrada.
- Conservar las respuestas y códigos HTTP actuales. Los rechazos previstos de validación, negocio y cuota quedan reflejados en la respuesta correspondiente.

## Capabilities

### Modified Capabilities

- `acceso-y-membresias`: impedir que el registro del manejador compartido incluya datos de la petición u objetos de error crudos.

## Impact

Manejador compartido de errores de Elysia. Se conservan los contratos HTTP, la autorización y los registros de auditoría de dominio.
