## Why

Un enlace antiguo al diagnóstico de saldos obliga a comenzar desde la primera página aunque aún queden páginas cercanas. La API también acepta formatos numéricos que la pantalla trata como inválidos.

## What Changes

- Ofrecer un enlace directo a la última página disponible y llevar el foco a sus resultados.
- Distinguir una página obsoleta de un diagnóstico sin discrepancias.
- Validar en la API números de página decimales y rangos seguros con los analizadores de los listados. Un parámetro rechazado conserva la respuesta 400.

## Capabilities

### New Capabilities

### Modified Capabilities

- `kardex-e-historial` amplía la navegación del diagnóstico de saldos.

## Impact

Vista y endpoint de solo lectura del diagnóstico de saldos. Las reglas de diagnóstico y la reconciliación de registros pertenecen a sus requisitos existentes.
