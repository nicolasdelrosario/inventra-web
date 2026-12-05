## ADDED Requirements

### Requirement: Edición recuperable de los datos de la empresa

El alta y la edición SHALL recortar los extremos de los datos de texto antes de validarlos y guardar los datos opcionales vacíos como nulos. La edición parcial SHALL conservar los datos omitidos y limitarse a la empresa activa y a su permiso administrativo.

#### Scenario: Borrar datos opcionales

- **WHEN** un administrador borra el RUC o el correo de contacto y guarda el formulario
- **THEN** la empresa activa SHALL guardar esos datos como ausentes y la pantalla SHALL mostrar los valores confirmados

#### Scenario: Datos informados inválidos

- **WHEN** el nombre o país queda vacío al recortarlo o el RUC o correo informado tiene formato inválido
- **THEN** el sistema SHALL rechazar la escritura y permitir corregir los campos del formulario

#### Scenario: La escritura se rechaza

- **WHEN** se intenta guardar un RUC o correo en uso, o falla el guardado
- **THEN** el formulario SHALL anunciar el motivo disponible y conservar los datos editados para corregir o reintentar
