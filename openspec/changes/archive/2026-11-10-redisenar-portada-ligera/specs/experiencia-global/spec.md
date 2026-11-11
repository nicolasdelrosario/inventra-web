## ADDED Requirements

### Requirement: Navegación inicial de la portada
La portada MUST mostrar la marca y ofrecer acceso a la navegación principal y al inicio de sesión desde el primer estado visible, sin requerir desplazamiento.

#### Scenario: Apertura de portada
- **WHEN** una persona abre la portada en móvil o escritorio
- **THEN** puede identificar Inventra y acceder a la navegación y al inicio de sesión sin desplazarse

### Requirement: Presentación honesta del producto
La portada MUST explicar el funcionamiento de Inventra mediante contenido fiel a sus capacidades reales y distinguir los datos de ejemplo de datos reales.

#### Scenario: Demostración ilustrativa
- **WHEN** la portada presenta datos ilustrativos de inventario
- **THEN** los identifica como ejemplo y no los presenta como datos reales de clientes

#### Scenario: Demo no disponible
- **WHEN** no existe un acceso de demostración habilitado
- **THEN** la portada no ofrece una acción que prometa acceder a una demo disponible

### Requirement: Contenido sin movimiento obligatorio
La portada MUST presentar el contenido esencial sin depender de animaciones y respetar la preferencia de movimiento reducido.

#### Scenario: Movimiento reducido
- **WHEN** la persona activa la preferencia de movimiento reducido
- **THEN** puede leer y utilizar la portada sin movimiento decorativo continuo
