## ADDED Requirements

### Requirement: Recuperación de página del diagnóstico de saldos

Cuando una página solicitada queda fuera de rango, la interfaz SHALL ofrecer la última página disponible. Los enlaces de paginación SHALL posicionar el foco al inicio de la lista de resultados.

#### Scenario: La página guardada queda fuera de rango

- **WHEN** el diagnóstico tiene discrepancias y la página solicitada es posterior a la última
- **THEN** la pantalla SHALL avisar que la página ya no está disponible y ofrecer la última página existente

#### Scenario: El diagnóstico está vacío

- **WHEN** el diagnóstico carece de discrepancias, incluso al visitar un enlace antiguo
- **THEN** la pantalla SHALL comunicar que no se encontraron descuadres ni asientos sin secuencia

#### Scenario: Parámetros de paginación inválidos en la API

- **WHEN** se solicita un número de página inválido para los listados o un tamaño fuera del intervalo de 1 a 100 filas
- **THEN** la API MUST devolver 400 sin ejecutar el diagnóstico
