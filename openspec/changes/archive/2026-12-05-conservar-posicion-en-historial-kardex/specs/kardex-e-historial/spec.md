## ADDED Requirements

### Requirement: Historial limitado a la posición del diagnóstico

El enlace de Kardex desde el diagnóstico SHALL abrir los asientos del producto, variante y almacén de la posición seleccionada. Los filtros simples y avanzados, la paginación y el CSV SHALL conservar ese alcance. La página SHALL identificar el alcance y enlazar al historial general.

#### Scenario: Cambiar el modo de filtro desde una posición

- **WHEN** una persona abre el Kardex desde el diagnóstico y cambia de modo de filtro
- **THEN** el historial y su exportación SHALL conservar el producto, la variante y el almacén originales.

#### Scenario: Identificador fuera de alcance

- **WHEN** la posición no existe, no tiene referencias válidas o pertenece a otra empresa
- **THEN** el historial MUST quedar vacío sin exponer datos ajenos.
