## ADDED Requirements

### Requirement: Filtro por tipo de alerta

Alertas y Notificaciones SHALL permitir consultar todos los tipos, stock bajo, lotes próximos a vencer o lotes vencidos. La consulta MUST aplicar el tipo dentro del alcance de la empresa y antes de paginar.

#### Scenario: Elegir tipo y estado de lectura

- **WHEN** una persona selecciona un tipo y activa «Sin leer»
- **THEN** la lista SHALL mostrar desde la primera página solo las alertas del tipo pendientes de lectura personal. El total del filtro SHALL indicar cuántas alertas de ese tipo tiene sin leer.

#### Scenario: Navegar y retirar el filtro

- **WHEN** una persona cambia de página o vuelve al selector de tipos
- **THEN** la navegación SHALL conservar el tipo y el modo de lectura. Al elegir todos los tipos SHALL volver a la primera página y conservar el modo de lectura de Notificaciones.

#### Scenario: Consultar un tipo sin coincidencias

- **WHEN** la consulta de un tipo no tiene resultados
- **THEN** la pantalla SHALL explicar que ese tipo no tiene alertas para el filtro vigente y permitir elegir otro tipo.

#### Scenario: Confirmar lecturas desde un listado filtrado

- **WHEN** una persona consulta un tipo y activa la lectura colectiva
- **THEN** la acción SHALL indicar su alcance y guardar la lectura personal para todas las alertas activas de la empresa. La campana SHALL seguir contando todos los tipos.
