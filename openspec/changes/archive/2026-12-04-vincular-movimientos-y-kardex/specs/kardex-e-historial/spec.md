## ADDED Requirements

### Requirement: Rastrear un asiento hasta su movimiento

El Kardex SHALL mostrar y exportar la referencia del movimiento y admitir búsqueda por ella. El ordenamiento por referencia y número de lote SHALL usar los valores mostrados. El Kardex SHALL enlazar el detalle si el movimiento pertenece a la empresa activa y el rol puede leerlo. El detalle SHALL ofrecer el historial de ese movimiento a los roles con permiso de lectura del Kardex.

#### Scenario: Movimiento con referencia o sin ella

- **WHEN** se consulta un asiento con un movimiento accesible
- **THEN** la vista SHALL permitir abrir el movimiento por su referencia o mediante «Ver movimiento» cuando no tenga referencia. El CSV conserva el valor de referencia almacenado.

#### Scenario: Historial de una transferencia

- **WHEN** se abre el Kardex desde el detalle de una transferencia
- **THEN** el Kardex SHALL incluir los asientos registrados de origen y destino del movimiento exacto. El filtro SHALL conservarse al cambiar de modo y al exportar, combinándose con el filtro por lote cuando ambos existan.

#### Scenario: Acceso limitado o movimiento inválido

- **WHEN** el rol carece del permiso de destino o la referencia de movimiento es ajena, ausente o inválida
- **THEN** la interfaz SHALL omitir el enlace no autorizado y la consulta por un identificador ajeno o inválido SHALL mostrar un resultado vacío sin revelar movimientos de otra empresa.
