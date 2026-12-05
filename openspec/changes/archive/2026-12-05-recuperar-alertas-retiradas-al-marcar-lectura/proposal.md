# Proposal

## Why

Eliminar un producto o un lote elimina también su alerta. Una persona que intente marcar ese aviso desde una pantalla anterior recibe un error genérico y la fila sigue visible. Una eliminación que coincide con el guardado también puede invalidar la referencia que usa la lectura.

## What Changes

- Tratar una alerta ausente de la empresa activa como un conflicto recuperable de lectura y actualizar la pantalla con el flujo de avisos desactualizados.
- Proteger la referencia de una alerta durante el registro de lectura. Si una eliminación adquiere prioridad, omitir ese aviso en la lectura colectiva y conservar la lectura de los avisos vigentes.
- Verificar la lectura individual y colectiva con una eliminación concurrente, el aislamiento por empresa y la recuperación con teclado. El alcance se limita a las acciones de lectura.

## Capabilities

### Modified Capabilities

- `alertas-inventario` cubre la recuperación cuando la alerta visible se elimina y la lectura en conjunto ante referencias retiradas.

## Impact

Servicio de alertas, recuperación de la lista y del contador, y pruebas de PostgreSQL y navegador.
