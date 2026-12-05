# Proposal

## Why

Las fichas de un registro inexistente muestran la recuperación del panel, pero un límite de carga compartido puede enviar HTTP 200 antes de validar el enlace.

## What Changes

- Resolver la disponibilidad de las fichas antes de empezar a enviar su contenido.
- Mantener la carga progresiva del panel en los listados para preservar la hidratación de Stock y Lotes.

## Capabilities

### Modified Capabilities

- `experiencia-global` precisa cuándo se comprueba la disponibilidad de una ficha protegida.

## Impact

Layouts del panel y de Almacenes y verificación de fichas en navegador. Los permisos, el aislamiento de empresa y la navegación de recuperación conservan sus reglas.
