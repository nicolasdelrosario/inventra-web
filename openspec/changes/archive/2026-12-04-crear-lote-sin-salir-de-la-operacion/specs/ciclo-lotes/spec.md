## ADDED Requirements

### Requirement: Alta de lotes desde una entrada de inventario

La hoja de entrada SHALL ofrecer el alta de lote para la posición completa de un producto con lotes cuando la persona tenga permiso de creación. El alta SHALL mostrar y conservar la posición seleccionada y crear un lote sin saldo conforme a las comprobaciones del servidor.

#### Scenario: Crear el lote que falta para una entrada
- **WHEN** una persona autorizada registra un lote desde una entrada en curso
- **THEN** el nuevo lote SHALL quedar disponible en el selector de esa posición y la hoja SHALL conservar el borrador. El alta SHALL conservar el stock y el Kardex hasta registrar la entrada

#### Scenario: Rechazar o cancelar el alta de lote
- **WHEN** el alta encuentra un conflicto o se cancela desde la hoja de entrada
- **THEN** la entrada SHALL permanecer editable con sus valores previos. Ante un conflicto la persona SHALL poder corregir el número en la hoja de lote
