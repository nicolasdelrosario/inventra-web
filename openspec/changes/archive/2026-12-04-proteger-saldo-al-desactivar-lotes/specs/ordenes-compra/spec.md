## ADDED Requirements

### Requirement: Recuperación cuando cambia el seguimiento por lotes de una recepción

Tras comprobar si la clave ya tiene un resultado, una recepción incompatible con el seguimiento vigente de lotes SHALL devolver `409` sin modificar la orden ni el inventario. La interfaz SHALL actualizar las opciones y permitir registrar las cantidades recuperadas con una clave nueva.

#### Scenario: Cambio de seguimiento antes de confirmar la recepción
- **WHEN** se reintenta una recepción que indica un lote después de desactivar el seguimiento, o que omite un lote después de activarlo
- **THEN** el servidor SHALL rechazar una solicitud sin recepción previa y el formulario SHALL permitir corregirla según la configuración vigente
