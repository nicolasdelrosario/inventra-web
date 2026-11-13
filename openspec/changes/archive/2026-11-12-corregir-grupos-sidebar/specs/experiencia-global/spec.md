## ADDED Requirements

### Requirement: Grupos del sidebar expanden sin navegar
Cada elemento del sidebar que contiene subopciones SHALL alternar su expansión sin cambiar la ruta actual, y como máximo un grupo SHALL permanecer expandido. Las opciones hijas SHALL conservar navegación directa a su destino.

#### Scenario: Abrir o cerrar un grupo
- **WHEN** la persona activa el nombre de un grupo del sidebar con subopciones
- **THEN** el grupo alterna su estado expandido y la ruta actual permanece igual

#### Scenario: Navegar a una opción hija
- **WHEN** la persona activa una opción hija visible del grupo
- **THEN** la aplicación navega a la ruta de esa opción

#### Scenario: Un solo grupo expandido
- **WHEN** la persona expande un grupo mientras otro grupo está abierto
- **THEN** el grupo anterior se contrae y solo el nuevo grupo permanece expandido

#### Scenario: Usar el control con teclado
- **WHEN** la persona enfoca un grupo y lo activa con teclado
- **THEN** el grupo alterna y expone su estado expandido o contraído a tecnologías de asistencia
