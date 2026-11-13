# Spec Delta

## MODIFIED Requirements

### Requirement: Filtros coherentes y verificables
El sistema MUST aplicar los filtros declarados de forma consistente entre estado de interfaz, parámetros, consultas y conteo, incluyendo identificadores relacionales y etiquetas. Los rangos numéricos MUST interpretar límites como límites inclusivos cuando ambos extremos se proporcionen, y como límite correspondiente cuando uno esté vacío. Al cambiar operador, el estado MUST conservar o transformar el valor a la forma que exige el operador y MUST NOT emitir una forma incompatible. Los controles MUST conservar el valor numérico que muestran y editan, incluida la precisión decimal permitida para importes.

#### Scenario: Filtrar por etiquetas
- **WHEN** se aplica un filtro por una o más etiquetas existentes
- **THEN** el listado MUST devolver registros asociados con al menos una de las etiquetas seleccionadas y mantener el mismo identificador de parámetro en cliente y servidor

#### Scenario: Filtro de campo relacionado
- **WHEN** se aplica un filtro avanzado a un campo relacional permitido en el listado
- **THEN** el sistema MUST resolverlo sobre la relación declarada o rechazarlo explícitamente, sin generar una consulta inválida ni ignorar silenciosamente el filtro

#### Scenario: Rango numérico parcial o completo
- **WHEN** se filtra por un rango numérico con dos límites o con uno vacío
- **THEN** el resultado MUST respetar el intervalo inclusivo o el único límite definido y mantener exactitud para campos monetarios en céntimos

#### Scenario: Cambiar filtro numérico escalar a rango
- **WHEN** se cambia un filtro numérico con valor escalar a «Está entre»
- **THEN** la interfaz MUST representar el valor como rango de dos posiciones conservando el valor escalar como límite y dejando vacío el otro extremo

#### Scenario: Cambiar filtro numérico rango a escalar
- **WHEN** se cambia un filtro numérico de rango a un operador escalar
- **THEN** la interfaz MUST representar el valor como escalar sin enviar un arreglo incompatible

#### Scenario: Rango vacío
- **WHEN** ambos límites de un filtro numérico de rango están vacíos
- **THEN** el filtro MUST permitir que el usuario complete cualquiera de los límites y MUST NOT aceptar valores no numéricos ni debilitar la validación del servidor

#### Scenario: Filtros serializados o recibidos por URL
- **WHEN** se carga un filtro numérico desde parámetros de URL o el backend procesa un filtro
- **THEN** los rangos válidos MUST conservar sus dos posiciones (incluidos extremos vacíos) y valores malformados MUST seguir siendo rechazados

#### Scenario: Precisión decimal en filtros monetarios
- **WHEN** se carga o edita un límite monetario decimal en un filtro numérico
- **THEN** el control MUST mostrar y conservar el mismo valor numérico sin redondearlo ni convertirlo a un formato inválido para un campo numérico
