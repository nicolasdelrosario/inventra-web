## ADDED Requirements

### Requirement: Gráficos solo para métricas aprobadas
El dashboard SHALL conservar su comportamiento actual y no SHALL activar gráficos mediante esta propuesta. Una futura presentación gráfica SHALL representar únicamente métricas aprobadas con definiciones acordadas; la valoración seguirá omitida mientras su fórmula no esté acordada.

#### Scenario: Gráficos no aprobados
- **WHEN** no se han acordado métricas y visualizaciones
- **THEN** el dashboard SHALL mantener la presentación vigente, sin gráficos nuevos ni métricas inferidas.

#### Scenario: Tenant y permisos
- **WHEN** un usuario consulta una visualización futura sin autorización o con contexto de otro tenant
- **THEN** el servidor SHALL impedir acceso o excluir datos ajenos sin revelarlos.

#### Scenario: Definición de métricas y períodos
- **WHEN** se acuerda una visualización
- **THEN** deberán especificarse métricas, fórmulas, agregación, períodos, zona horaria, filtros, datos vacíos y actualización; no se inventan series en esta propuesta.

#### Scenario: Integridad y accesibilidad
- **WHEN** se evalúa una futura representación gráfica
- **THEN** la propuesta SHALL comprobar coherencia con reportes/stock/kardex, alternativas accesibles no visuales y límites de rendimiento antes de aprobación.
