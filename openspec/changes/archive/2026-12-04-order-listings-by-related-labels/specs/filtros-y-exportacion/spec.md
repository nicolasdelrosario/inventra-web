## ADDED Requirements

### Requirement: Orden por nombres relacionados

Productos SHALL ordenar Categoría y Unidad por sus nombres. Movimientos SHALL ordenar Origen y Destino por nombre de almacén. Movimientos y Almacenes SHALL ordenar Responsable por el nombre y apellido que muestran. Los listados y sus CSV MUST conservar el orden solicitado y un desempate estable por fila.

#### Scenario: Identificadores y nombres en distinto orden

- **WHEN** se solicita ordenar una columna relacionada cuyos identificadores no siguen el orden de los nombres
- **THEN** las páginas y el CSV completo SHALL seguir los nombres, en el sentido elegido, dentro de la empresa activa.

#### Scenario: Coincide el nombre de pila

- **WHEN** dos responsables tienen el mismo nombre de pila
- **THEN** el orden por Responsable SHALL distinguir sus apellidos tal como se muestran.
