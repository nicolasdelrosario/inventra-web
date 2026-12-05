## ADDED Requirements

### Requirement: Identificación de responsables en filtros de inventario

El filtro de responsable en Almacenes y Movimientos SHALL mostrar el nombre completo y el correo de cada persona autorizada para aparecer como opción. El selector SHALL buscar por esos datos visibles y aplicar el filtro por identificador en la empresa activa.

#### Scenario: Dos responsables comparten el nombre

- **WHEN** una persona abre el filtro con dos responsables homónimos
- **THEN** el selector SHALL presentar sus opciones por separado y permitir distinguirlas y recorrerlas por teclado
- **AND** al elegir uno, el listado SHALL usar su identificador y conservar los demás criterios activos
