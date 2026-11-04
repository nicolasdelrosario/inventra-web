## Contexto

El dashboard define conteos y omite la valoración no aprobada. No se presuponen métricas, períodos ni librerías de visualización.

## Decisiones de diseño

- Mantener presentación y métricas actuales hasta acuerdo expreso.
- Tratar definiciones/fórmulas, período y zona horaria, filtros, refresco, estados vacíos, accesibilidad y rendimiento como bloqueantes.
- Revisar explícitamente la spec principal antes de autorizar implementación; validar tenant y permisos en servidor.

## Riesgos

Una gráfica atractiva puede ocultar semántica incorrecta o datos cruzados. No se eligen visualizaciones ni se activan cambios aquí.
