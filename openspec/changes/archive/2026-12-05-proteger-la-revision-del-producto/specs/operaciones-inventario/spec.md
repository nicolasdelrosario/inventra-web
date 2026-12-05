## ADDED Requirements

### Requirement: Protección de la revisión editada del producto

La hoja de producto SHALL enviar la revisión del catálogo que abrió desde la ficha o el listado y los valores originales de los campos personalizados editados. El servidor SHALL comprobarlos bajo el bloqueo del producto de la empresa activa. MUST avanzar la revisión al modificar el producto o sus etiquetas. Una revisión enviada MUST ser una fecha ISO con milisegundos. Las solicitudes existentes pueden omitir estas comprobaciones.

#### Scenario: Dos personas guardan la misma revisión

- **WHEN** dos personas envían ediciones basadas en la misma revisión y la primera que se guarda cambia los datos de catálogo del producto o sus etiquetas
- **THEN** el otro guardado SHALL recibir HTTP 409 sin cambiar el producto, su variante estándar, sus etiquetas, sus campos personalizados ni su auditoría.

#### Scenario: Editar valores personalizados de forma simultánea

- **WHEN** un guardado solo cambia el valor de un campo personalizado
- **THEN** otras hojas SHALL poder guardar sus ediciones si dejaron intacto ese campo. Si intentan modificar ese campo desde un valor anterior, SHALL recibir HTTP 409 y conservar el borrador.

#### Scenario: Continuar después de un conflicto

- **WHEN** la hoja recibe un conflicto por revisión desactualizada
- **THEN** SHALL conservar los valores editados, anunciar el conflicto y ofrecer abrir la ficha guardada en otra pestaña. El formulario MUST impedir otro envío de la revisión rechazada.

#### Scenario: Guardar mediante un cliente existente

- **WHEN** una solicitud anterior omite la revisión y guarda un producto autorizado
- **THEN** el servidor SHALL guardar el cambio con las reglas de catálogo existentes y avanzar la revisión si cambian los datos del producto o sus etiquetas.
