## ADDED Requirements

### Requirement: Conservación de valores intactos al guardar un producto

El formulario SHALL enviar solo los campos personalizados cuyo valor cambió. El servidor MUST conservar los valores omitidos y tratar las distintas escrituras de un mismo UUID como la misma referencia.

#### Scenario: Cambios simultáneos en campos distintos

- **WHEN** una sesión guarda un valor y otra guarda una edición abierta antes que dejó ese campo intacto
- **THEN** el sistema SHALL conservar el valor de la primera edición y guardar los cambios de la segunda

#### Scenario: Usar distintas escrituras del identificador

- **WHEN** se envía un valor usando el UUID de su definición con distinta capitalización
- **THEN** el servidor SHALL aplicar el valor a la misma definición de la empresa
- **AND** si la solicitud contiene el mismo UUID con distintas escrituras, SHALL rechazarla sin guardar cambios

### Requirement: Recuperación del borrador al retirar una definición

Si se intenta guardar un valor para una definición que ya no está disponible, la API SHALL responder con un conflicto sin modificar el producto ni sus valores. La interfaz SHALL ofrecer corregir el borrador después de consultar las definiciones vigentes.

#### Scenario: Otra sesión elimina una definición antes de que se guarde su primer valor

- **WHEN** se intenta guardar un borrador que contiene un valor para esa definición
- **THEN** la hoja SHALL permitir quitar solo los valores de las definiciones retiradas y guardar las demás ediciones
