# Spec Delta

## ADDED Requirements

### Requirement: Etiquetas y cifras visibles de las comparaciones

El resumen SHALL mostrar cada barra de actividad y de stock por almacén junto a la fecha o almacén correspondiente y su cifra exacta en una tabla HTML. Las barras de entradas y salidas SHALL compartir una escala. Los filtros del reporte de movimientos SHALL identificar UTC antes de ejecutar la consulta.

#### Scenario: Comparación con datos operativos

- **WHEN** una persona autorizada abre el resumen con movimientos y existencias
- **THEN** cada día UTC tiene valores visibles de entradas y salidas, cada almacén con saldo tiene su nombre y total de variantes, y cada barra se puede atribuir a la cifra de su celda

#### Scenario: Vista angosta o lectura asistida

- **WHEN** se consulta la comparación en una pantalla angosta o con tecnología de asistencia
- **THEN** se pueden leer fechas, almacenes y cantidades sin depender de la forma o el color de las barras

#### Scenario: Filtrar movimientos cerca de medianoche

- **WHEN** una persona abre los filtros de movimientos o compara el reporte con el resumen
- **THEN** los campos de fecha indican UTC y las consultas conservan sus límites vigentes de día UTC

## MODIFIED Requirements

### Requirement: Dashboard de inventario

El resumen SHALL mostrar los totales de productos y almacenes, incluidos inactivos, y de alertas activas reconciliadas. SHALL contar productos activos por debajo de su mínimo global. Las métricas SHALL respetar la empresa activa y los permisos. La valoración de control interno SHALL usar costo promedio ponderado por variante y almacén con historial monetario completo y autorizado. Con saldos positivos de costo desconocido o historial incompleto, SHALL indicar valoración incompleta.

#### Scenario: Métrica dentro del tenant
- **WHEN** un usuario autorizado consulta el dashboard de su empresa
- **THEN** el sistema SHALL calcular cada métrica aprobada usando exclusivamente datos de esa empresa

#### Scenario: Métricas acordadas del dashboard
- **WHEN** un usuario autorizado consulta el dashboard de su empresa
- **THEN** el sistema SHALL mostrar los totales de productos y almacenes (incluidos los inactivos), alertas activas reconciliadas y productos activos por debajo de su mínimo global configurado

#### Scenario: Conteos totales incluyen registros inactivos
- **WHEN** el tenant tiene productos o almacenes inactivos
- **THEN** los totales del dashboard SHALL incluir esos productos y almacenes, mientras la métrica de stock bajo SHALL conservar únicamente productos activos

#### Scenario: Mínimo global de stock
- **WHEN** el stock de un producto se compara con el mínimo configurado para ese producto
- **THEN** el sistema SHALL contar un producto activo como stock bajo solo cuando su stock total relevante sea menor que ese mínimo, sin sustituirlo por mínimos específicos de almacén

#### Scenario: Valoración interna completa
- **WHEN** todo stock positivo tiene historial Kardex completo y costo promedio ponderado conocido
- **THEN** el sistema SHALL mostrar el valor actual en céntimos/PEN con alcance explícito de control interno, sin presentarlo como valoración contable o tributaria

#### Scenario: Valoración histórica incompleta
- **WHEN** existe stock positivo sin historial monetario completo o con costo desconocido
- **THEN** el sistema SHALL omitir el total monetario e indicar valoración incompleta, sin inferir ni modificar costos legados

#### Scenario: Usuario sin permiso de alertas
- **WHEN** un usuario consulta el dashboard sin permiso para leer alertas
- **THEN** el sistema SHALL omitir la métrica de alertas y SHALL mantener las demás métricas dentro del tenant activo

#### Scenario: Alertas de otro tenant
- **WHEN** el dashboard del tenant activo se consulta mientras otro tenant tiene alertas activas
- **THEN** el conteo SHALL incluir exclusivamente las alertas activas reconciliadas del tenant activo

### Requirement: Reportes de inventario filtrables

El sistema SHALL ofrecer reportes de stock actual, movimientos, inventario por almacén o categoría y stock bajo. SHALL aplicar los filtros de fecha, almacén y producto pertinentes y aislar los datos por empresa. El reporte de movimientos SHALL interpretar las fechas en UTC, con inicio inclusivo a las 00:00 de la fecha inicial y fin exclusivo a las 00:00 del día siguiente a la fecha final.

#### Scenario: Filtrar reporte

- **WHEN** un usuario autorizado solicita un reporte con fechas, almacén o producto
- **THEN** el sistema SHALL devolver únicamente filas que coincidan con todos los filtros aplicables y pertenezcan a su empresa

#### Scenario: Fechas UTC del reporte de movimientos

- **WHEN** un usuario solicita movimientos para un rango de fechas
- **THEN** el sistema SHALL incluir el instante inicial UTC y el último instante del día final, SHALL excluir el instante previo al inicio y el instante de las 00:00 UTC del día siguiente, independientemente de la zona horaria del servidor

#### Scenario: Coherencia con inventario

- **WHEN** un reporte muestra existencias o movimientos
- **THEN** sus cantidades SHALL ser consistentes con las operaciones de inventario y el kardex registrados, sin inventar métricas financieras

#### Scenario: Filtro hacia otra empresa

- **WHEN** el filtro referencia un almacén o producto de otro tenant
- **THEN** el servidor SHALL denegar o excluir la referencia sin revelar datos ajenos
