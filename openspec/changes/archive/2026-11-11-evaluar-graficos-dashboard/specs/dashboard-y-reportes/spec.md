## ADDED Requirements

### Requirement: Gráficos operativos con métricas definidas
El dashboard SHALL mostrar actividad diaria de unidades de entrada/salida en los últimos siete días calendario UTC (sin transferencias) y variantes con saldo positivo por almacén. SHALL usar exclusivamente datos del tenant y respetar permisos de lectura de movimientos/stock/almacenes. Cada representación gráfica SHALL tener una tabla HTML equivalente; no habrá polling ni dependencia externa de visualización.

#### Scenario: Actividad diaria en UTC
- **WHEN** un usuario con permiso de lectura de movimientos consulta el dashboard
- **THEN** el gráfico y su tabla SHALL mostrar unidades de entradas y salidas por día UTC durante siete días inclusivos, excluyendo transferencias

#### Scenario: Tenant y permisos
- **WHEN** un usuario consulta una visualización futura sin autorización o con contexto de otro tenant
- **THEN** el servidor SHALL impedir acceso o excluir datos ajenos sin revelarlos.

#### Scenario: Variantes con existencia por almacén
- **WHEN** un usuario tiene permiso de lectura de stock y almacenes
- **THEN** el dashboard SHALL mostrar por almacén la cantidad de variantes distintas con stock positivo y una tabla equivalente, sin sumar unidades de medida heterogéneas

#### Scenario: Sin permiso o sin movimientos
- **WHEN** el usuario carece del permiso o no existen filas para un período/dimensión
- **THEN** el bloque protegido SHALL omitirse o mostrar estado vacío/cero apropiado, sin omitir la alternativa tabular de los datos visibles
