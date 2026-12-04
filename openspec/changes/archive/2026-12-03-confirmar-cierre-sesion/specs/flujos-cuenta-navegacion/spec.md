## ADDED Requirements

### Requirement: Cierre de sesión confirmado

La interfaz MUST esperar la respuesta exitosa del servidor antes de llevar a la persona a inicio de sesión. Ante fallo, MUST informar que el cierre no pudo completarse y permitir reintentar.

#### Scenario: El servidor rechaza el cierre

- **WHEN** la solicitud de cierre de sesión falla
- **THEN** la persona se queda en el espacio actual, recibe un aviso y puede volver a solicitar el cierre desde el menú

#### Scenario: El servidor confirma el cierre

- **WHEN** el servidor responde con éxito y retira la cookie de sesión
- **THEN** la interfaz limpia los datos consultados y muestra el inicio de sesión
