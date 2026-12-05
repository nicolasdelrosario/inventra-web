## ADDED Requirements

### Requirement: Catálogo activo al preparar una orden de compra

Para crear o editar un borrador y registrar su envío, el servidor MUST comprobar en la transacción que cada partida tenga un producto activo de la empresa y una variante activa de ese producto.

#### Scenario: Una referencia se desactiva mientras se prepara la orden

- **WHEN** se intenta crear, editar o enviar un borrador con un producto o una variante que se desactivó
- **THEN** el servidor SHALL devolver un conflicto sin cambiar la orden ni sus partidas. El detalle del borrador SHALL identificar la partida afectada y permitir reemplazarla a quien pueda editarla.

#### Scenario: Borrador antiguo sin variante

- **WHEN** se intenta enviar un borrador con una partida que carece de variante
- **THEN** el servidor SHALL conservar el borrador y el detalle SHALL pedir una variante para esa partida.

#### Scenario: Se desactiva el catálogo tras el envío

- **WHEN** una orden enviada o parcial conserva referencias que se desactivaron después del envío
- **THEN** la recepción SHALL seguir disponible según las cantidades y la configuración de inventario de la orden.
