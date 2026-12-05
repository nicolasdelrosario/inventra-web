## ADDED Requirements

### Requirement: Estados recuperables del restablecimiento

La interfaz SHALL confirmar el cambio solo al recibir el código de éxito del endpoint web. Los formularios de recuperación SHALL impedir envíos simultáneos y conservar el foco del control activado durante la consulta.

El servidor MUST comprobar la longitud mínima de la contraseña después de recortar los espacios de los extremos.

#### Scenario: El servidor rechaza la contraseña

- **WHEN** la solicitud devuelve 422 por una contraseña inválida
- **THEN** el formulario SHALL pedir una contraseña válida y permitir corregirla con el mismo enlace

#### Scenario: La respuesta de servicio es temporal o inesperada

- **WHEN** falla la conexión, el servidor devuelve un error temporal o no llega una confirmación válida
- **THEN** el formulario SHALL indicar que no se pudo completar la solicitud y permitir reintentar

#### Scenario: El servidor confirma el cambio

- **WHEN** la respuesta contiene la confirmación de restablecimiento
- **THEN** el formulario SHALL anunciar el cambio, vaciar la contraseña e impedir otro envío
