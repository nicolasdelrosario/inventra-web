# Spec Delta

## ADDED Requirements

### Requirement: Permisos de consulta y acciones en la ficha de producto

La ficha SHALL exigir permiso de lectura del producto y cargar cada sección relacionada solo con el permiso de lectura correspondiente. Los controles, hojas y acciones colectivas de escritura SHALL requerir el mismo permiso efectivo que su operación de servidor. La selección y la exportación SHALL estar disponibles para las filas autorizadas.

#### Scenario: Persona con acceso de solo lectura al catálogo

- **WHEN** una persona con permisos de lectura del catálogo abre una ficha, navega sus tablas o selecciona filas
- **THEN** puede consultar, filtrar y exportar los datos autorizados sin que aparezcan controles de escritura que su rol no permite

#### Scenario: Selección en una pantalla estrecha

- **WHEN** una persona selecciona filas visibles de una tabla de la ficha en móvil
- **THEN** puede acceder a la exportación y limpiar la selección mediante controles que caben en el área visible

#### Scenario: Ficha con permisos parciales

- **WHEN** una persona puede leer el producto y solo una parte de sus recursos relacionados
- **THEN** la ficha conserva los datos del producto y muestra únicamente las secciones y acciones autorizadas

#### Scenario: Persona autorizada para escribir en catálogo

- **WHEN** la persona tiene permiso para crear, actualizar o eliminar en la ficha
- **THEN** la interfaz muestra las acciones correspondientes y la API continúa comprobando los permisos de cada operación

## MODIFIED Requirements

### Requirement: Interacción accesible y adaptable

Las páginas MUST admitir navegación por teclado, exponer su estado a tecnologías de asistencia y adaptarse sin desbordamiento horizontal. Las toolbars MUST mantener el tamaño de sus botones y alinear «Opciones de vista» con las demás acciones en espacios estrechos y a la derecha en espacios amplios. El layout protegido MUST evitar scroll vacío por altura mínima y márgenes, y conservar el scroll del contenido y el sidebar en móvil y escritorio.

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
