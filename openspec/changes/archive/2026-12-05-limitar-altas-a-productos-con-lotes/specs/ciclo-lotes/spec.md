## ADDED Requirements

### Requirement: Elegibilidad del producto al crear un lote

La búsqueda del alta general SHALL mostrar productos activos con seguimiento por lotes de la empresa activa. El filtro SHALL aplicarse antes del límite de resultados. El servidor MUST validar el seguimiento vigente y la pertenencia de todas las referencias antes de insertar metadatos.

#### Scenario: Buscar un producto elegible

- **WHEN** una persona autorizada busca en el alta general por nombre o SKU
- **THEN** el selector SHALL devolver coincidencias de productos con seguimiento de la empresa activa y conservar las reglas vigentes para seleccionar variantes.

#### Scenario: Alta con seguimiento desactivado

- **WHEN** una persona solicita la creación de un lote para un producto sin seguimiento, incluido un cambio de configuración posterior a la selección
- **THEN** el servidor MUST rechazar el alta sin crear lote, movimiento, saldo ni asiento de Kardex. La hoja SHALL conservar el borrador y comunicar la causa.

#### Scenario: Alta de metadatos elegible

- **WHEN** las referencias pertenecen a la empresa, la persona tiene permiso y el producto usa seguimiento
- **THEN** el alta SHALL crear el lote con saldo cero conforme a las reglas vigentes, sin afectar stock ni Kardex.
