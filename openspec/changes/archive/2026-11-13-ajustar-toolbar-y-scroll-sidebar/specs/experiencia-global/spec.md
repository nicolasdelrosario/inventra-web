## MODIFIED Requirements

### Requirement: Interacción accesible y adaptable
Las páginas MUST permitir navegar los controles interactivos con teclado, exponer su estado a tecnologías de asistencia y adaptar el contenido al ancho de pantalla sin desplazamiento horizontal. Las toolbars compartidas MUST alinear «Opciones de vista» junto a las demás acciones cuando se apilan en contenedores estrechos, conservar su alineación derecha cuando hay espacio amplio y mantener el tamaño estándar de los botones. El layout protegido MUST evitar scroll vertical vacío causado únicamente por la altura mínima del contenedor y sus márgenes, conservando el desplazamiento de contenido largo y el sidebar en móvil y escritorio.

#### Scenario: Opciones de vista en toolbar estrecha
- **WHEN** una toolbar compartida se adapta a un contenedor estrecho
- **THEN** «Opciones de vista» queda alineada a la izquierda junto a las demás acciones y sus botones mantienen su tamaño estándar

#### Scenario: Navegación por teclado
- **WHEN** una persona recorre una página usando solo teclado
- **THEN** el foco visible sigue el orden de lectura y no cae en controles ocultos o colapsados

#### Scenario: Vista móvil
- **WHEN** una persona abre una página operativa en una pantalla estrecha
- **THEN** el contenido y las acciones principales siguen disponibles sin desbordamiento horizontal

#### Scenario: Opciones de vista en toolbar amplia
- **WHEN** una toolbar compartida dispone de espacio para su disposición amplia
- **THEN** «Opciones de vista» permanece alineada a la derecha y sus botones mantienen su tamaño estándar

#### Scenario: Dashboard sin contenido alto
- **WHEN** el contenido del área protegida no supera la altura visible disponible en móvil o escritorio
- **THEN** el layout no introduce desplazamiento vertical vacío por la altura mínima combinada con márgenes del inset

#### Scenario: Dashboard con contenido largo
- **WHEN** el contenido del área protegida supera la altura visible disponible
- **THEN** se conserva el desplazamiento vertical real y el funcionamiento del sidebar
