# Spec Delta

## ADDED Requirements

### Requirement: Estado independiente de las tablas de la ficha de producto

Las tablas de proveedores, opciones y variantes SHALL guardar de forma independiente su página, tamaño, orden, filtros y modo de filtrado. La ficha SHALL restaurar ese estado desde la URL. La exportación SHALL aplicar el estado de la tabla elegida y conservar el alcance del producto y de la empresa.

#### Scenario: Cambiar una tabla de la ficha

- **WHEN** una persona cambia la página, el orden, un filtro o el modo de una tabla
- **THEN** las otras tablas conservan sus controles y resultados

#### Scenario: Buscar y exportar proveedores

- **WHEN** se busca por el nombre de un proveedor y se exportan los resultados
- **THEN** la tabla y el CSV contienen las coincidencias del producto autorizado de la empresa, según el alcance elegido

#### Scenario: Abrir un enlace anterior

- **WHEN** se abre una ficha con parámetros anteriores compartidos
- **THEN** el sistema conserva los parámetros compatibles en las tablas correspondientes y respeta los parámetros específicos ya presentes

## MODIFIED Requirements

### Requirement: Filtros coherentes y verificables

El sistema MUST aplicar los filtros de forma coherente entre interfaz, URL, consulta y conteo, incluidos campos relacionados y etiquetas. Los rangos numéricos MUST usar límites inclusivos y respetar el único límite informado. Al cambiar operador, el estado MUST conservar o adaptar el valor a su formato válido sin emitir datos incompatibles. Los controles MUST preservar la precisión numérica, incluidos los decimales permitidos para importes.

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
