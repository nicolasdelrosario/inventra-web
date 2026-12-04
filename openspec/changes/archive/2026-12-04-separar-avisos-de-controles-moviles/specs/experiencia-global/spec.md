# Spec Delta

## ADDED Requirements

### Requirement: Avisos transitorios compatibles con las confirmaciones

El sistema SHALL presentar los avisos transitorios por debajo de la cabecera en pantallas estrechas y en la esquina inferior derecha en pantallas amplias. La región anunciada de avisos SHALL tener un nombre en español.

#### Scenario: Abrir una confirmación mientras se muestra un aviso

- **WHEN** la persona abre una hoja de confirmación en móvil mientras sigue visible un aviso de la acción anterior
- **THEN** los botones del pie de la hoja permanecen visibles y utilizables, y el aviso continúa disponible durante su presentación
