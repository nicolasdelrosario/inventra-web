## MODIFIED Requirements

### Requirement: Límites y caducidad

El sistema MUST limitar la creación a 3 demos confirmadas por IP en una ventana móvil de una hora cuando exista una IP de cliente configurada como confiable, y cada espacio MUST limitarse a 100 productos, 500 movimientos y 10 almacenes. Cada demo MUST expirar a las 2 horas de su creación.

#### Scenario: Cuota de creación excedida

- **WHEN** tres creaciones desde una IP confiable siguen dentro de la ventana
- **THEN** el sistema rechaza nuevas creaciones sin persistir espacios ni extender la espera
- **AND** responde `429` con `Retry-After` hasta que venza el evento más antiguo de la ventana

#### Scenario: Falla de la carga inicial

- **WHEN** la creación falla al cargar los datos de una demo
- **THEN** el sistema revierte todo el espacio y conserva el cupo de esa IP para reintentar

#### Scenario: Cuotas del espacio excedidas

- **WHEN** una operación superaría el límite de productos, movimientos o almacenes
- **THEN** se rechaza sin persistir cambios parciales

#### Scenario: Demo expirada

- **WHEN** una sesión solicita el espacio después de 2 horas
- **THEN** el servidor deniega acceso y el proceso automático de limpieza elimina el espacio y sus datos asociados sin tocar otros tenants

#### Scenario: Limpieza programada en Vercel

- **WHEN** Vercel ejecuta el schedule de limpieza con `CRON_SECRET`
- **THEN** envía un `POST` autenticado cada 15 minutos y el servicio elimina únicamente demos vencidas en lotes seguros
