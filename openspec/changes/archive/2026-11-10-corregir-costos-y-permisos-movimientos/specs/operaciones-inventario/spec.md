# Spec Delta

## ADDED Requirements

### Requirement: Conservar el costo capturado en entradas
El sistema MUST persistir el costo unitario introducido para cada partida de entrada y MUST actualizar con ese costo los valores monetarios del kardex y del saldo.

#### Scenario: Entrada con costos unitarios
- **WHEN** una persona autorizada registra una entrada con una o más partidas y un costo unitario positivo para cada una
- **THEN** cada partida y su registro de kardex conservan el costo equivalente en céntimos y el saldo monetario se calcula con ese valor

### Requirement: Ocultar creación de movimientos sin permiso
La interfaz MUST mostrar la acción para crear movimientos solo a las personas que tengan el permiso `CREATE_MOVEMENT`; la autorización del servidor continúa siendo obligatoria.

#### Scenario: Usuario sin permiso de creación
- **WHEN** una persona puede leer movimientos, pero no tiene `CREATE_MOVEMENT`
- **THEN** la lista de movimientos no muestra la acción «Nuevo movimiento» y el servidor sigue rechazando intentos de creación

#### Scenario: Usuario autorizado para crear movimientos
- **WHEN** una persona tiene `CREATE_MOVEMENT`
- **THEN** la lista de movimientos muestra la acción «Nuevo movimiento» y permite abrir el formulario
