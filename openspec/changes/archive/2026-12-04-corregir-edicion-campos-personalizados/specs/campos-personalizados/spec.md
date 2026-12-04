## ADDED Requirements

### Requirement: Edición de valores en el formulario de producto
El formulario SHALL mantener cada cambio de campo personalizado visible y conservar los valores de los demás campos. SHALL mostrar junto al campo el error de un valor inválido y bloquear el guardado hasta que se corrija.

#### Scenario: Editar campos de distintos tipos
- **WHEN** una persona autorizada cambia campos personalizados de texto, número, fecha o booleano y guarda el producto
- **THEN** los controles SHALL mostrar cada cambio y el sistema SHALL guardar todos los valores válidos según su tipo, incluidos el cero y el booleano falso

#### Scenario: Corregir un valor inválido
- **WHEN** una persona ingresa un valor numérico incompleto o inválido
- **THEN** el formulario SHALL conservar el borrador, mostrar el error en el campo y permitir corregirlo antes de enviar el producto

#### Scenario: Quitar un valor o cancelar la edición
- **WHEN** una persona quita explícitamente un valor y guarda, o cancela una edición y vuelve a abrir el formulario
- **THEN** el sistema SHALL aplicar el borrado al guardar y SHALL cargar los valores persistidos al reabrir la edición tras cancelar

#### Scenario: Editar otro producto desde el listado
- **WHEN** una persona cierra la edición de un producto y abre la edición de otra fila
- **THEN** el formulario SHALL iniciar con los valores guardados del producto elegido
