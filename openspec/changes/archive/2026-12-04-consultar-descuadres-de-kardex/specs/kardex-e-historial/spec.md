# Spec Delta

## MODIFIED Requirements

### Requirement: Diagnóstico histórico no destructivo

La detección de divergencias entre stock, lotes y kardex MUST ser de solo lectura y no modificar los datos. La reconciliación y creación de movimientos compensatorios quedan fuera de esta capacidad y MUST requerir una decisión y aprobación explícitas en un cambio posterior. El Kardex SHALL enlazar a una vista paginada con los descuadres y asientos sin secuencia autorizados para la empresa activa.

#### Scenario: Se detecta discrepancia

- **WHEN** una revisión encuentra saldos históricos divergentes
- **THEN** el sistema MUST informar la discrepancia sin reescribir registros ni saldos

#### Scenario: Diagnóstico sin reconciliación

- **WHEN** el diagnóstico informa una discrepancia
- **THEN** el sistema MUST conservar stock, lotes, movimientos e historial sin cambios

#### Scenario: Total de lotes por encima del límite del stock

- **WHEN** la suma histórica de lotes excede el rango de una posición de stock
- **THEN** el diagnóstico SHALL mostrar el total exacto y el saldo registrado. Los totales fuera del rango seguro de JavaScript SHALL representarse como cadenas decimales enteras

#### Scenario: La posición de stock está ausente

- **WHEN** un saldo de lotes o el último saldo secuenciado es distinto de cero y falta la posición de stock
- **THEN** el diagnóstico SHALL indicar el saldo disponible en la fuente y distinguir el stock ausente del saldo registrado en cero

#### Scenario: Consultar una discrepancia desde Kardex

- **WHEN** una persona autorizada abre el diagnóstico en la web
- **THEN** puede leer los saldos, el motivo y las referencias de su empresa sin desplazamiento horizontal a 320 px, navegar entre páginas y abrir los registros para los que tiene permiso de lectura

#### Scenario: Acceso al diagnóstico sin permiso

- **WHEN** una persona sin permiso de lectura de Kardex solicita el diagnóstico
- **THEN** la API y la vista SHALL denegar el acceso a los datos
