## MODIFIED Requirements

### Requirement: Recuperación de filtros por identificador guardados en enlaces

Un criterio de listado por referencia SHALL validar el formato de sus identificadores antes de ejecutar la comparación en PostgreSQL. Un criterio con uno o más identificadores malformados SHALL producir cero coincidencias para ese criterio, con la misma semántica en el listado y la exportación completa. Los demás criterios SHALL conservar el operador lógico elegido y el alcance de empresa.

#### Scenario: Abrir un enlace con una selección inválida

- **WHEN** un enlace contiene un filtro por referencia con un identificador malformado en un selector sencillo o avanzado
- **THEN** el listado SHALL cargar, conservar el criterio activo y permitir retirarlo desde el control de filtro visible
- **AND** el criterio inválido SHALL producir cero coincidencias incluso con un operador de exclusión

#### Scenario: Selección activa ausente de las opciones

- **WHEN** una selección activa deja de figurar entre las opciones del filtro
- **THEN** el control SHALL indicar que hay una selección no disponible sin mostrar el identificador como etiqueta
- **AND** el selector SHALL ofrecer quitar las opciones no disponibles conservando las disponibles, el operador y los demás criterios. Al activar la acción con el teclado, el foco SHALL volver al selector.

#### Scenario: Filtrar referencias vacías

- **WHEN** se aplica «Está vacío» o «No está vacío» a una columna de referencias
- **THEN** el listado SHALL comparar la presencia de la referencia sin convertir una cadena vacía a UUID

#### Scenario: Exportar después de abrir un enlace filtrado

- **WHEN** se solicita la exportación completa con un criterio por referencia malformado
- **THEN** el CSV SHALL aplicar la misma condición que el listado y los mismos límites de empresa y permisos
