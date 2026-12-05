# Proposal

## Why

La ficha y el listado guardan un formulario completo de producto. Si otra persona guarda primero, una edición abierta desde la versión anterior puede sobrescribir sus datos, incluido el mínimo que usa la alerta de stock y el costo compartido con la variante estándar.

## What Changes

- Enviar la revisión con la que se abrió la hoja de edición. Comprobarla después de bloquear el producto y antes de aplicar los cambios.
- Conservar el borrador y abrir la ficha guardada en otra pestaña ante HTTP 409. Evitar volver a enviar la revisión rechazada.
- Avanzar la revisión cuando cambian el producto o sus etiquetas. Comprobar por campo los valores personalizados editados para conservar los guardados de campos independientes. Mantener la compatibilidad con solicitudes existentes que omiten la revisión.
- Verificar guardados concurrentes, el catálogo guardado, la variante, la auditoría y la recuperación desde ambos puntos de entrada de la interfaz.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` protege la revisión de la ficha editada en el catálogo.

## Impact

Edición de productos en ficha y listado, validación de la API, transacción de catálogo y pruebas de integración y navegador.
