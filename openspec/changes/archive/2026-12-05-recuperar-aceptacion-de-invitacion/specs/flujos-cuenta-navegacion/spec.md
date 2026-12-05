## ADDED Requirements

### Requirement: Aceptación recuperable de invitaciones

La ficha SHALL distinguir el rechazo de un enlace y los fallos temporales de verificación. SHALL comprobar la sesión vigente, conservar el enlace al cambiar de cuenta y presentar los fallos de aceptación sin descartar los datos editados.

#### Scenario: La verificación falla temporalmente

- **WHEN** la lectura de la invitación o de la sesión falla temporalmente
- **THEN** la ficha SHALL ofrecer un reintento del mismo enlace y conservar el foco de quien usa el teclado durante la espera
- **AND** una respuesta de enlace inválido SHALL ofrecer volver al inicio de sesión y orientar a solicitar un nuevo enlace

#### Scenario: El enlace se abrió con otra cuenta

- **WHEN** la cuenta activa corresponde a un correo distinto del invitado o a una demo
- **THEN** la ficha SHALL ofrecer cerrar esa sesión y regresar al mismo enlace. Según el correo invitado, SHALL permitir iniciar sesión con esa cuenta o completar su alta

#### Scenario: Falla la aceptación o cambia el enlace

- **WHEN** el servidor rechaza una aceptación mientras se muestra el formulario
- **THEN** el error SHALL aparecer junto a la acción y la ficha SHALL conservar el borrador para el siguiente intento
- **AND** si la persona abre otro enlace, solo se deben mostrar y enviar los datos de la nueva invitación
