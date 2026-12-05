## ADDED Requirements

### Requirement: Contraste del texto de acción en ambos temas

Los enlaces y controles activos con texto morado SHALL tener una relación de contraste de al menos 4,5:1 con su superficie en los temas claro y oscuro, incluso al recibir foco o al pasar el puntero.

#### Scenario: Consultar acciones operativas en modo oscuro

- **WHEN** una persona abre un enlace de compra, un movimiento desde Kardex o un detalle de auditoría
- **THEN** el texto de las acciones SHALL ser legible sobre la superficie activa y permitir distinguir el foco por teclado

#### Scenario: Cambiar el tema de una página con enlaces y botones

- **WHEN** una persona cambia entre los modos claro y oscuro
- **THEN** los enlaces públicos y operativos SHALL conservar su contraste. Los botones primarios SHALL conservar la combinación de fondo y texto propia de su tema.
