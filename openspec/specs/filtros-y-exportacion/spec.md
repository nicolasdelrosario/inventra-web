# Filtros y exportación Specification

## Purpose

Esta capacidad define filtros coherentes para listados paginados y exportaciones CSV que explicitan su alcance, respetan permisos y protegen a quien abre el archivo.

## Requirements

### Requirement: Filtros coherentes y verificables
El sistema MUST aplicar los filtros declarados de forma consistente entre estado de interfaz, parámetros, consultas y conteo, incluyendo identificadores relacionales y etiquetas. Los rangos numéricos MUST interpretar límites como límites inclusivos cuando ambos extremos se proporcionen, y como límite correspondiente cuando uno esté vacío.

#### Scenario: Filtrar por etiquetas
- **WHEN** se aplica un filtro por una o más etiquetas existentes
- **THEN** el listado MUST devolver registros asociados con al menos una de las etiquetas seleccionadas y mantener el mismo identificador de parámetro en cliente y servidor

#### Scenario: Filtro de campo relacionado
- **WHEN** se aplica un filtro avanzado a un campo relacional permitido en el listado
- **THEN** el sistema MUST resolverlo sobre la relación declarada o rechazarlo explícitamente, sin generar una consulta inválida ni ignorar silenciosamente el filtro

#### Scenario: Rango numérico parcial o completo
- **WHEN** se filtra por un rango numérico con dos límites o con uno vacío
- **THEN** el resultado MUST respetar el intervalo inclusivo o el único límite definido y mantener exactitud para campos monetarios en céntimos

### Requirement: Exportaciones CSV con alcance explícito
El sistema MUST distinguir la exportación de la página actual, todos los resultados que cumplen los filtros y filas seleccionadas. Las modalidades completas MUST usar exactamente el mismo tenant, permisos y conjunto de filtros que el listado, sin limitarse inadvertidamente a filas de la página cargada.

#### Scenario: Exportar página actual
- **WHEN** se solicita exportar la página visible
- **THEN** el archivo MUST contener únicamente las filas de esa página y el interfaz MUST identificar este alcance

#### Scenario: Exportar resultados filtrados
- **WHEN** se solicita exportar todos los resultados filtrados
- **THEN** el archivo MUST incluir todas las coincidencias autorizadas, no solo la página en memoria, dentro de límites de tamaño declarados

#### Scenario: Exportar selección
- **WHEN** se solicita exportar filas seleccionadas
- **THEN** el archivo MUST contener únicamente filas seleccionadas visibles/autorizadas según el contrato del listado

### Requirement: CSV seguro y límites comunicados
El sistema MUST escapar correctamente delimitadores, comillas y saltos de línea, neutralizar valores que una hoja de cálculo interprete como fórmulas y comunicar cualquier límite o truncamiento en vez de presentar un archivo incompleto como completo.

#### Scenario: Celda con fórmula
- **WHEN** un valor exportado comienza con un carácter que permite ejecución de fórmula en hojas de cálculo
- **THEN** el CSV MUST neutralizarlo sin perder el contenido textual y mantener el archivo válido

#### Scenario: Límite alcanzado
- **WHEN** la cantidad de filas supera el límite de exportación permitido
- **THEN** el sistema MUST informar el límite y MUST NOT afirmar que el archivo contiene todos los resultados

### Requirement: Privacidad de filtros y exportaciones
Las consultas y exportaciones MUST restringirse a la empresa activa y permisos de servidor, conforme a `validar-aislamiento-multiempresa` y `asegurar-acceso-y-membresias`.

#### Scenario: Identificador de otra empresa en filtros
- **WHEN** un filtro o solicitud de exportación referencia entidades ajenas
- **THEN** el sistema MUST omitirlas o rechazar la solicitud sin revelar información entre empresas

#### Scenario: Rol sin permiso para el listado
- **WHEN** un usuario solicita exportar un listado para el cual no tiene permiso de lectura
- **THEN** el servidor MUST rechazar la solicitud sin devolver sus filas
