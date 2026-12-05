## Why

Las suites de inventario y compras comparten la base local `tenant_test`. Sus procesos pueden intentar crear el esquema al mismo tiempo. Además, el fallo de Kardex simulado por una suite puede interrumpir la recepción de otra.

## What Changes

- Coordinar la preparación del esquema en las suites de inventario, compras, alertas y filtros.
- Provocar un conflicto real de secuencia de Kardex limitado a la posición de prueba.
- Verificar que las cuatro suites funcionan en paralelo desde una base vacía y al reutilizarla.

## Capabilities

### New Capabilities

### Modified Capabilities

- `verificacion-integracion-local` cubre la ejecución concurrente y el aislamiento de los fallos de prueba en `tenant_test`.

## Impact

El cambio se limita a las pruebas locales y al ayudante que prepara el esquema de integración. Los casos validan la base de loopback esperada antes de crear datos.
