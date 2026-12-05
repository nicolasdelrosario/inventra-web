## MODIFIED Requirements

### Requirement: Avisos transitorios compatibles con las confirmaciones

Fuera de un panel modal, el sistema SHALL presentar los avisos debajo de la cabecera en pantallas estrechas y en la esquina inferior derecha en pantallas amplias. Durante la presentación de un aviso con un panel modal, el sistema SHALL reservar una franja encima del panel para el aviso más reciente. La región anunciada de avisos SHALL tener un nombre en español.

#### Scenario: Abrir una confirmación mientras se muestra un aviso

- **WHEN** la persona abre un formulario o una confirmación mientras sigue visible el aviso de una acción anterior
- **THEN** el aviso aparece encima del panel y los campos y botones permanecen utilizables en móvil y escritorio

#### Scenario: Mostrar un aviso dentro de un panel modal

- **WHEN** una operación muestra un aviso con el panel modal abierto
- **THEN** la región de avisos lo anuncia, el aviso se muestra fuera del panel y el espacio reservado se libera al terminar su presentación
