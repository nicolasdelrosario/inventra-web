## ADDED Requirements

### Requirement: Recuperar una pestaña con una sesión anterior

Las pestañas de la aplicación SHALL comprobar la sesión al recibir un aviso de cambio y al regresar a una vista protegida. Si la sesión activa difiere del contexto de una vista abierta, la interfaz MUST impedir interacciones con el espacio anterior y avisar antes de abandonar el documento.

#### Scenario: Cambio en otra pestaña con una edición abierta

- **WHEN** se cambia de empresa en una pestaña y otra conserva un formulario de la empresa anterior
- **THEN** la segunda pestaña SHALL anunciar el cambio sin recargarse por sí sola y SHALL advertir que se perderán las ediciones sin guardar al continuar a la sesión actual

#### Scenario: Pestaña que no recibió el aviso

- **WHEN** se vuelve a mostrar una pestaña o se restaura una página y la sesión ya cambió
- **THEN** la vista SHALL comprobar la sesión y ofrecer la misma salida al contexto actual
