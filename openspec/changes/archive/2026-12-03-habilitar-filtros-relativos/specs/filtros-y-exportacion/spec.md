## ADDED Requirements

### Requirement: Intervalos de fecha relativos a hoy

Los filtros avanzados de fecha MUST permitir aplicar un intervalo con una cantidad entera y una unidad. El período MUST comenzar en el día actual de `America/Lima` desplazado por esa cantidad de períodos, y abarcar un día, siete días o treinta días según la unidad. La tabla y el CSV MUST aplicar los mismos límites de fecha, incluido el inicio y excluido el fin.

#### Scenario: Aplicar un intervalo relativo

- **WHEN** una persona aplica un desplazamiento entero con una unidad válida desde cualquiera de los dos menús avanzados
- **THEN** el sistema muestra el intervalo configurado y filtra tanto el listado como el CSV para ese período de la empresa activa

#### Scenario: Lote con fecha UTC registrada

- **WHEN** un intervalo relativo se aplica al vencimiento o fabricación de un lote
- **THEN** el sistema compara los días UTC registrados con las fechas del intervalo

#### Scenario: Valor incompatible

- **WHEN** la URL contiene una expresión relativa inválida o la persona cambia entre un operador relativo y uno absoluto
- **THEN** la expresión inválida no devuelve filas y el cambio de operador limpia el valor anterior para que la persona pueda completar el nuevo filtro
