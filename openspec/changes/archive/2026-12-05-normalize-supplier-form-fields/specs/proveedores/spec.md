## MODIFIED Requirements

### Requirement: Datos opcionales en la edición de proveedores

La interfaz y la API SHALL aplicar las mismas reglas al crear o editar. El nombre MUST contener texto tras recortar los extremos. RUC, contacto, correo, teléfono, dirección y notas SHALL guardar valores vacíos o de solo espacios como `null`. Los valores informados de RUC, correo y teléfono MUST cumplir su formato después del recorte.

#### Scenario: Desactivar un proveedor sin RUC

- **WHEN** una persona edita y desactiva un proveedor cuyo RUC está vacío
- **THEN** la hoja SHALL permitir guardar el estado y conservar los vínculos del proveedor.

#### Scenario: Enviar un nombre sin contenido

- **WHEN** una persona intenta crear o editar un proveedor con un nombre vacío o de solo espacios
- **THEN** la solicitud MUST rechazarse sin guardar cambios.

#### Scenario: Pegar datos con espacios en los extremos

- **WHEN** una persona guarda un proveedor con RUC, correo o teléfono válidos rodeados de espacios
- **THEN** esos valores SHALL guardarse recortados.

#### Scenario: Omitir un campo opcional al editar mediante la API

- **WHEN** una solicitud de edición omite un campo opcional
- **THEN** la API SHALL conservar el valor de ese campo.

## ADDED Requirements

### Requirement: Corrección de campos en la hoja de proveedor

Las acciones de la hoja SHALL permanecer accesibles mientras se desplazan los campos. Un envío inválido SHALL conservar los valores ingresados, asociar los mensajes a sus campos y enfocar el primer control que requiere corrección.

#### Scenario: Corregir el formulario después del envío

- **WHEN** se intenta enviar una hoja con uno o más campos inválidos
- **THEN** la hoja SHALL permanecer abierta con los valores ingresados, asociar el mensaje a cada campo inválido y enfocar el primero.
