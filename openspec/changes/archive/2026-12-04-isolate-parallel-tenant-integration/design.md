## Context

Cada suite usa empresas de prueba distintas. La preparación del esquema y el disparador que simula un fallo de Kardex operan sobre la base compartida.

## Goals / Non-Goals

- Poder ejecutar las cuatro suites sobre la misma base desechable sin coordinar sus tiempos de inicio.
- Conservar la comprobación de reversión de existencias, partidas, movimientos y secuencia de Kardex.
- Mantener la validación de la base y del esquema requeridos por los casos.

## Decisions

- Reutilizar el ayudante de preparación del esquema. Un bloqueo transaccional por base coordina la inspección y la creación. Una transacción con lectura confirmada permite que los demás procesos vean las tablas una vez creadas.
- Simular el fallo mediante una secuencia anterior en la posición de stock del caso. El índice único de Kardex rechaza la siguiente inserción duplicada. La prueba comprueba el código del conflicto y restaura la secuencia de la posición.

## Risks / Trade-offs

- La inicialización del esquema se coordina entre procesos. Las pruebas comienzan a crear sus datos una vez que el esquema está disponible.

## Verificación local

Con `TEST_DATABASE_URL` apuntando a `tenant_test` en loopback e `INTEGRATION_ALLOW_SCHEMA_RESET=1`, se pueden ejecutar las cuatro suites juntas.

```sh
pnpm exec node --import tsx --test --test-concurrency=4 \
  tests/tenant-isolation.integration.test.ts \
  tests/purchase-orders.integration.test.ts \
  tests/inventory-alerts.integration.test.ts \
  tests/filters.integration.test.ts
```
