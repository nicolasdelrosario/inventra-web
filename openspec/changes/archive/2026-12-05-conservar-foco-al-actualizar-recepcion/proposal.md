## Why

El control para reintentar una actualización de recepción desaparece al activarse y deja sin foco a quien usa el teclado. El formulario necesita comunicar el estado de la consulta mientras mantiene los datos ingresados.

## What Changes

- Conservar el foco en un aviso de estado durante el reintento y comunicar su resultado.
- Mantener las cantidades editadas y bloquear nuevos registros hasta que termine la actualización.

## Capabilities

### New Capabilities

### Modified Capabilities

- `ordenes-compra` amplía la recuperación de la consulta de recepción.

## Impact

El alcance se limita al formulario de recepción y su prueba de navegador. Los contratos de recepción y sus permisos pertenecen a los requisitos existentes.
