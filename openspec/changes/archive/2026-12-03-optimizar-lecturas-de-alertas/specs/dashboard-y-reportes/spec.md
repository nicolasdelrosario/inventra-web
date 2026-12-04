## ADDED Requirements

### Requirement: Vista previa de alertas del dashboard

El dashboard SHALL obtener en una misma consulta el total de alertas activas reconciliadas y el detalle de hasta las cinco más recientes de la empresa. El dashboard SHALL ofrecer acceso al listado completo solo a usuarios con permiso de lectura.

#### Scenario: Más de cinco alertas activas

- **WHEN** un usuario autorizado abre el dashboard de una empresa con más de cinco alertas activas
- **THEN** el dashboard muestra el total y hasta las cinco alertas activadas más recientemente, con orden estable por identificador si tienen la misma fecha

#### Scenario: Sin permiso o con alertas en otra empresa

- **WHEN** un usuario abre el dashboard
- **THEN** el sistema excluye las alertas de otras empresas y, si el usuario carece de permiso de lectura, omite la consulta, el conteo, la vista previa y su enlace
