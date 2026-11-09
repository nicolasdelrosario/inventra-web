# Spec Delta

## ADDED Requirements

### Requirement: Orientación visual del área operativa
El dashboard y su navegación compartida MUST presentar una jerarquía visual coherente con la identidad de Inventra y permitir identificar la ubicación y las acciones disponibles sin ocultar los datos reales del tenant.

#### Scenario: Resumen operativo adaptable
- **WHEN** una persona autorizada consulta el dashboard en móvil o escritorio
- **THEN** identifica las métricas y alertas disponibles y puede acceder a sus acciones sin desbordamiento horizontal

#### Scenario: Navegación según rol
- **WHEN** una persona navega por el área protegida
- **THEN** identifica la sección actual y solo se presentan las opciones permitidas por su rol según las reglas existentes

#### Scenario: Información de la empresa activa
- **WHEN** una persona cambia de empresa y consulta el dashboard
- **THEN** el resumen conserva los datos y métricas autorizados de la empresa activa, sin revelar datos de otra empresa
