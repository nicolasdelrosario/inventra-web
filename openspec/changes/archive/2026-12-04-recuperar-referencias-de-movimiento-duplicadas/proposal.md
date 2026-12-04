# Proposal

## Why

Al registrar un movimiento con una referencia ya usada en la empresa, PostgreSQL rechaza la operación y la API devuelve un error genérico. El formulario puede indicar qué dato corregir y permitir reintentar con los demás datos que la persona ya ingresó.

## What Changes

- Traducir el conflicto de unicidad de la referencia a una respuesta 409 con un mensaje en español.
- Señalar y enfocar «Número de referencia», conservar el formulario y permitir el reintento.
- Verificar que el conflicto no deje movimientos, ajustes de saldo ni registros de Kardex adicionales.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` incorpora un conflicto recuperable para referencias de movimiento duplicadas.

## Impact

El cambio afecta el registro de movimientos en la API y en su formulario. La aceptación incluye dos solicitudes concurrentes con la misma referencia y un reintento con la referencia corregida.
