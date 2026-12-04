## ADDED Requirements

### Requirement: Fecha prevista de calendario

La fecha prevista de una orden de compra SHALL representar el día elegido. El formulario y el detalle SHALL presentar ese mismo día independientemente de la zona horaria.

#### Scenario: Guardar una fecha prevista

- **WHEN** una persona elige una fecha prevista y abre la orden desde otra zona
- **THEN** el detalle y el formulario de edición muestran el día registrado
