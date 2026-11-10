# Tasks

## 1. Auditoría

- [x] 1.1 Medir texto, contornos/iconos/estados representativos en las tres vistas pobladas, ambos temas y anchos; documentar método, ratios y límites.
- [x] 1.2 Probar viewer, clerk y admin con datos aislados; registrar lectura y acciones visibles por rol. No se enviaron mutaciones HTTP.
- [x] 1.3 Corregir el contorno bajo 3:1, re-medir foco/hover y documentar límites y hallazgos.

## Workflow follow-up

- Validar y archivar OpenSpec; revisar diff y crear commit limitado a evidencia, sin push.

### Avance parcial

- `mediciones.md` registra texto y controles representativos de stock/lotes/Kardex en 390/1440, claro/oscuro, además de roles viewer/clerk/admin y las limitaciones de cobertura.
- Los tokens compartidos y el hover oscuro fueron corregidos; los nuevos ratios mínimos de contorno de filtro son 3.23:1 claro y 3.49:1 oscuro. Focus ring, iconos y placeholder también superan sus mínimos representativos.
