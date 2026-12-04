## ADDED Requirements

### Requirement: Navegación desde la fila al registro de origen

Los reportes de stock actual, por almacén, stock bajo y movimientos SHALL ofrecer enlaces a las posiciones o movimientos que respaldan sus filas a usuarios con permiso de lectura del destino. El destino SHALL mantener el alcance de la empresa activa. La exportación SHALL conservar sus columnas de datos declaradas.

#### Scenario: Investigar una posición de stock
- **WHEN** se sigue el enlace desde Stock actual o Por almacén para un producto con varias posiciones
- **THEN** Control de stock SHALL mostrar únicamente la posición de la variante y almacén indicados en la fila

#### Scenario: Investigar stock bajo
- **WHEN** se sigue el enlace de un producto desde Stock bajo
- **THEN** Control de stock SHALL mostrar únicamente las posiciones de ese producto de la empresa activa

#### Scenario: Investigar un movimiento con varias filas o sin referencia
- **WHEN** se sigue un enlace de un movimiento con varias filas en el reporte o con referencia vacía
- **THEN** el enlace SHALL abrir el movimiento asociado a esa fila por su identificador
