# Design

## Context

El layout protegido comparte cabecera, breadcrumb y sidebar entre páginas; la navegación se filtra por rol. El resumen consulta métricas y alertas por empresa activa. Ver propuesta para alcance.

## Goals / Non-Goals

**Goals:** Consistencia con la portada, claridad de orientación y jerarquía operativa, accesibilidad y comportamiento existente.

**Non-Goals:** Replicar el hero promocional, copiar la marca de Hallmark o rediseñar cada módulo interno.

## Decisions

- Adaptar la composición de Hallmark Coral y la portada: tipografía contrastada, superficies neutrales y divisores discretos, con morado de Inventra como acento funcional. No trasladar sombras o decoración de marketing a tareas frecuentes.
- Conservar sidebar, breadcrumbs y componentes existentes en vez de reemplazar las primitivas de navegación: su filtrado por rol y comportamiento móvil ya están integrados.
- Reorganizar solo la presentación del dashboard; mantener consultas, permisos, conteos, enlaces y estados, sin introducir cifras ni gráficas ficticias.
- El layout protegido ya incluye un landmark principal; evitar anidar otro en el dashboard y comprobar los demás consumidores del shell.

## Risks / Trade-offs

- [El shell afecta todas las páginas protegidas] → revisar rutas internas representativas, escritorio, móvil, temas y menús.
- [Un rediseño puede ocultar datos o controles para roles específicos] → comprobar permisos existentes, alertas vacías y con datos y distintas empresas de prueba aisladas.
- [La referencia es una página comercial] → priorizar densidad, legibilidad y acciones propias de un producto operativo.
