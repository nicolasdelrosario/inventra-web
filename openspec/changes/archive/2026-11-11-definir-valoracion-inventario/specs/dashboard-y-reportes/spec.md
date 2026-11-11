## MODIFIED Requirements

### Requirement: Dashboard de inventario
El sistema SHALL presentar el total de productos y almacenes del tenant (incluidos los inactivos), el conteo de alertas activas reconciliadas para la lectura y la cantidad de productos activos cuyo stock está por debajo del mínimo global configurado, usando exclusivamente datos del tenant activo. El conteo de alertas SHALL respetar los permisos de lectura; si el usuario no tiene permiso, el dashboard SHALL omitir esa métrica. El dashboard SHALL ofrecer una valoración de control interno por variante y almacén con costo promedio ponderado solo cuando el historial monetario sea completo y autorizado; si hay saldos positivos sin costo conocido SHALL mostrar el estado incompleto, nunca una cifra cero engañosa. Esta métrica no es contable ni tributaria.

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
