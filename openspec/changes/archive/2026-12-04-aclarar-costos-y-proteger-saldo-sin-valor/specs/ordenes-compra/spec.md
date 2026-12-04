## ADDED Requirements

### Requirement: Rechazo recuperable por saldo previo sin valoración

Después de comprobar la clave de idempotencia, una recepción que el Kardex rechaza por el saldo previo sin valoración SHALL devolver `409`, conservar la orden, el inventario y el historial, y permitir recuperar los datos editables.

#### Scenario: Reintento con saldo en conflicto
- **WHEN** se reintenta una recepción sin resultado registrado y la posición de destino tiene existencias sin valoración que impiden aplicar su costo
- **THEN** la hoja SHALL mostrar el conflicto, identificar el producto y la variante si el saldo tiene historial secuenciado y permitir revisar las cantidades sin confirmar otra recepción
