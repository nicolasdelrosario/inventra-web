## MODIFIED Requirements

### Requirement: Preparación y entrega del CSV de una tabla

El menú de exportación y la barra de selección SHALL indicar la preparación en el control que inició la descarga y aceptar una sola solicitud pendiente por tabla. Antes de entregar un CSV, la aplicación MUST comprobar que siguen vigentes el usuario, la empresa y el rol con los que se abrió la tabla.

#### Scenario: Preparar y reintentar una exportación completa

- **WHEN** una persona exporta todos los resultados
- **THEN** el control SHALL indicar la espera, conservar el foco y evitar solicitudes repetidas desde la misma tabla. Si falla, SHALL permitir reintentar.

#### Scenario: Preparar el CSV de la página o la selección

- **WHEN** se solicita la página o la selección visible
- **THEN** el control SHALL indicar la espera, conservar el foco y permitir reintentar si falla. Si la sesión sigue vigente, el CSV SHALL contener las filas del alcance elegido al iniciar, incluso si cambió la página o la selección.

#### Scenario: La sesión cambia mientras se prepara el archivo

- **WHEN** el usuario, la empresa o el rol cambian tras abrir la tabla y antes de entregar un CSV
- **THEN** la interfaz MUST omitir la descarga e informar del cambio. La persona podrá continuar mediante el aviso de sesión.

#### Scenario: Cambiar lo que muestra la tabla antes de exportar

- **WHEN** se encola un filtro o se solicita un cambio de modo, página u orden
- **THEN** la tabla SHALL indicar la actualización y pausar nuevas exportaciones en el menú y la barra de selección hasta mostrar los resultados de la consulta. Las demás tablas de la ficha SHALL conservar sus acciones según su propia consulta.

#### Scenario: Abandonar la tabla antes de recibir el CSV

- **WHEN** la persona sale de la tabla que inició la exportación antes de que el navegador reciba el archivo
- **THEN** la interfaz SHALL omitir la descarga y los avisos de la operación anterior.
