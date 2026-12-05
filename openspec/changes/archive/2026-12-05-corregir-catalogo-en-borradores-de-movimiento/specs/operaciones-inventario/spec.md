## ADDED Requirements

### Requirement: Recuperación de partidas con referencias de catálogo no disponibles

El servicio MUST comprobar en la transacción que el producto y la variante de cada partida pertenecen a la empresa activa y corresponden entre sí. SHALL responder con un conflicto que permita identificar la referencia rechazada si desapareció o si su estado impide la operación. La respuesta a una referencia ajena MUST ser la misma que a una referencia ausente.

#### Scenario: Un producto o una variante se desactiva durante una entrada

- **WHEN** se registra una entrada por compra o devolución con una partida cuyo producto o variante acaba de desactivarse
- **THEN** el servidor SHALL conservar los movimientos, el stock, las reservas, los lotes y el Kardex anteriores. La hoja SHALL indicar el campo afectado, dar el foco al selector que permita corregirlo y bloquear el envío mientras permanezca la selección inválida.

#### Scenario: Una referencia desaparece durante la preparación

- **WHEN** se elimina la variante elegida o el producto deja de estar disponible antes del registro
- **THEN** la hoja SHALL conservar el resto del borrador y permitir reemplazar o quitar la partida. Elegir otro producto o variante SHALL conservar la cantidad y limpiar el lote y el costo asociados a la referencia anterior.

#### Scenario: Corrección del rechazo confirmado

- **WHEN** la persona corrige la selección y vuelve a registrar el borrador
- **THEN** la hoja SHALL enviar la operación corregida con una clave nueva. Si falta confirmar la respuesta original, SHALL mantener el flujo de reintento con la misma solicitud.

#### Scenario: Una operación admite un artículo inactivo

- **WHEN** la operación corresponde a un ajuste o a un retiro permitido de existencias
- **THEN** la inactividad de la referencia SHALL respetar las reglas vigentes de la operación.
