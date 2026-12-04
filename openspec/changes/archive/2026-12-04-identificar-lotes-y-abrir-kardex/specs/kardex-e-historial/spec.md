## ADDED Requirements

### Requirement: Mantener el historial limitado al lote seleccionado

Cuando una consulta contiene identificadores de lote, el historial MUST limitar filas, paginación y exportación a esos lotes y sus posiciones dentro de la empresa activa. Los filtros de la tabla SHALL operar dentro de ese ámbito en todos los modos. La interfaz SHALL identificar el filtro y permitir quitarlo.

#### Scenario: Filtros avanzados y exportación

- **WHEN** se usa el filtro de un lote con filtros avanzados, búsqueda por comando o con el CSV
- **THEN** el resultado SHALL seguir limitado a los eventos del lote. Un lote con el mismo número de otra variante o almacén queda fuera de la consulta.

#### Scenario: Lote ajeno, inválido o sin historial

- **WHEN** el identificador no es válido, no corresponde a un lote de la empresa activa o ese lote carece de historial
- **THEN** el historial SHALL mostrar un resultado vacío sin añadir otros lotes o exponer datos ajenos.
