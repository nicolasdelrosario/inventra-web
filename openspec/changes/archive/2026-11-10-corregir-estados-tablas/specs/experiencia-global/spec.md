# Spec Delta

## ADDED Requirements

### Requirement: Lectura de tablas sin resultados
Las tablas paginadas MUST comunicar la ausencia de resultados de manera visible y coherente con el total de páginas, también en pantallas estrechas.

#### Scenario: Tabla ancha sin resultados en móvil
- **WHEN** una tabla sin resultados es más ancha que el área visible de una pantalla estrecha
- **THEN** el mensaje de ausencia de resultados es visible sin desplazamiento horizontal

#### Scenario: Paginación vacía
- **WHEN** una tabla no tiene páginas de resultados
- **THEN** la interfaz comunica la ausencia de páginas sin mostrar una página actual mayor que el total y no ofrece navegación a páginas inexistentes
