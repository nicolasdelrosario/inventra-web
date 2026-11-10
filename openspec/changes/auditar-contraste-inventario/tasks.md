# Tasks

## 1. Auditoría

- [x] 1.1 Medir texto representativo en las tres vistas pobladas, ambos temas y anchos, y un control de filtro de stock; documentar método, ratios y límites. No representa una auditoría exhaustiva de controles.
- [x] 1.2 Probar acceso de lectura/acciones visibles de viewer y lectura de admin con datos aislados; registrar resultados y límites. Clerk y mutaciones HTTP no probados.
- [x] 1.3 Documentar el hallazgo del contorno de filtros bajo 3:1 como asunto que requiere corrección/verificación; no extrapolarlo a otros controles sin medir.

## Workflow follow-up

- Validar y archivar OpenSpec; revisar diff y crear commit limitado a evidencia, sin push.

### Avance parcial

- `mediciones.md` registra ratios numéricos de muestras de texto de las tres tablas pobladas a 390/1440 y en ambos temas, junto con el método y las exclusiones. La prueba se hizo como administrador; la tarea permanece abierta hasta medir controles representativos y roles restringidos.
- Seguimiento: viewer vio filas de stock/lotes sin controles de escritura, y Kardex redirigió por falta de permiso; admin accedió a las tres vistas. No se midieron ratios fiables de bordes/iconos/estados de control; la pasada exploratoria que forzó el tema fue descartada.
- Se midió un contorno representativo de filtro en claro (1.26:1) y oscuro (aprox. 1.5:1 sobre superficie oscura); abrir seguimiento para reforzar contornos y medir iconos/estados/los controles restantes antes de cerrar la auditoría.
