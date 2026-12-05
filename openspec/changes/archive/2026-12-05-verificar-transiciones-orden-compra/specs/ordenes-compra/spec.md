## ADDED Requirements

### Requirement: Verificación del envío y la cancelación de una orden

La API SHALL identificar la orden, la acción y la revisión solicitada en la confirmación HTTP emitida después de aplicar la transición. El cliente SHALL verificar esa identificación y el estado HTTP esperado antes de anunciar que se registró el envío o la cancelación.

#### Scenario: Respuesta incompleta o correspondiente a otra solicitud

- **WHEN** la respuesta se pierde o llega sin la confirmación de la orden, la acción o la revisión esperada
- **THEN** el detalle SHALL actualizar el estado desde el servidor sin anunciar éxito. Si la orden sigue en borrador, SHALL mostrar un aviso accesible junto a las acciones y permitir volver a confirmar la versión visible una vez terminada la actualización.

#### Scenario: Se interrumpe la respuesta después de guardar

- **WHEN** la transición se guarda pero el navegador pierde su confirmación
- **THEN** la actualización SHALL mostrar el estado guardado y retirar las acciones de borrador. El detalle MUST NOT enviar otra transición automáticamente.

#### Scenario: Transición rechazada

- **WHEN** la revisión es obsoleta o la solicitud carece del permiso o del acceso a la orden
- **THEN** el servidor MUST rechazarla sin cambiar la orden, sin emitir confirmación y sin revelar datos de otra empresa.
