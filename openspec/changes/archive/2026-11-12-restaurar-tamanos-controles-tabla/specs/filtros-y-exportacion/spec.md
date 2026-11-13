## ADDED Requirements
### Requirement: Tamaño consistente de controles de tabla
Los controles de tabla MUST conservar sus tamaños compactos existentes independientemente del ancho de pantalla, sin impedir que el layout se adapte.

#### Scenario: Controles en pantallas estrechas
- **WHEN** los controles de tabla se muestran en una pantalla estrecha
- **THEN** los botones y controles conservan sus tamaños compactos y el layout se adapta sin cambiar esos tamaños

#### Scenario: Controles en pantallas amplias
- **WHEN** los controles de tabla se muestran en una pantalla amplia
- **THEN** conservan los mismos tamaños compactos y el layout responsive vigente
