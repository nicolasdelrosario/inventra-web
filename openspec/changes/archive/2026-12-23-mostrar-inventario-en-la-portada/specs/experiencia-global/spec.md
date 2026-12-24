## MODIFIED Requirements

### Requirement: Presentación honesta del producto
La portada MUST explicar el funcionamiento de Inventra mediante contenido fiel a sus capacidades reales y distinguir los datos de ejemplo de datos reales. Los roles, estados y reglas que mencione SHALL coincidir con los de la aplicación.

#### Scenario: Demostración ilustrativa
- **WHEN** la portada presenta datos ilustrativos de inventario
- **THEN** los identifica como ejemplo y no los presenta como datos reales de clientes

#### Scenario: Demo no disponible
- **WHEN** no existe un acceso de demostración habilitado
- **THEN** la portada no ofrece una acción que prometa acceder a una demo disponible

#### Scenario: Demo disponible
- **WHEN** el acceso de demostración está habilitado
- **THEN** la portada lo presenta como acción principal junto al inicio de sesión

## ADDED Requirements

### Requirement: Muestra interactiva de inventario
La portada SHALL ofrecer una muestra ilustrativa en la que registrar una entrada o una salida actualiza a la vez las existencias, el saldo y el kardex de ejemplo. La muestra MUST NOT consultar ni guardar datos.

#### Scenario: Registrar un movimiento de ejemplo
- **WHEN** una persona registra una entrada o una salida con puntero o teclado
- **THEN** el saldo, las cajas y la primera fila del kardex reflejan el mismo resultado y el cambio se anuncia a tecnologías de asistencia

#### Scenario: Saldo por debajo del mínimo
- **WHEN** el saldo de ejemplo es menor que el mínimo
- **THEN** la muestra presenta el aviso de stock bajo con el saldo y el mínimo

#### Scenario: Salida sin existencias suficientes
- **WHEN** la salida de ejemplo supera el saldo
- **THEN** la acción no está disponible y el saldo no llega a ser negativo

#### Scenario: Movimiento reducido
- **WHEN** la persona prefiere movimiento reducido
- **THEN** los cambios de la muestra se aplican sin animación
