# navegacion-sidebar Specification

## Purpose
TBD - created by archiving change animar-submenus-sidebar. Update Purpose after archive.

## Requirements

### Requirement: Transición de submenús

Los submenús SHALL abrirse y cerrarse con una transición breve que comunique el cambio de estado, con indicador de flecha sincronizado. La transición SHALL respetar la preferencia de movimiento reducido y conservar la exclusividad existente de un único grupo abierto.

#### Scenario: Abrir o cerrar un grupo

- **WHEN** la persona activa un grupo que contiene opciones
- **THEN** el contenido y su flecha cambian de estado con una animación sincronizada
- **AND** cualquier otro grupo abierto se cierra

#### Scenario: Movimiento reducido

- **WHEN** el sistema indica `prefers-reduced-motion: reduce`
- **THEN** la apertura y el cierre no realizan movimiento animado
