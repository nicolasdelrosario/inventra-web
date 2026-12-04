# Proposal

## Why

La creación de una demo registra el consumo de cuota antes de preparar el espacio. Un fallo en la carga inicial consume un cupo sin entregar la demo, y la respuesta de límite indica una hora completa aunque el cupo se libere antes.

## What Changes

- Confirmar el consumo de cuota junto con todos los datos de la demo. Una carga fallida deja disponible el cupo para reintentar.
- Informar en `Retry-After` el tiempo hasta la liberación del siguiente cupo de la IP. Conservar el límite de tres creaciones por hora bajo concurrencia.
- Mantener los límites de recursos, la caducidad, las reglas de dominio y el contrato de la limpieza programada.

## Capabilities

### Modified Capabilities

- `demostracion-temporal`: consumo atómico y tiempo de espera de la cuota de creación.

## Impact

Servicio de demo y pruebas de integración. La corrección usa las tablas e interfaces actuales, sin migración.
