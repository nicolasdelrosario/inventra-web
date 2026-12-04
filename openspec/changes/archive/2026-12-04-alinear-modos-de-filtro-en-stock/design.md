# Design

## Context

El selector de filtros ya registra el modo activo en `filterFlag`. La página y el CSV completo comparten un parser y un servicio de stock, igual que los listados de lotes y kardex.

## Decisions

- Leer `filterFlag` con los valores ya definidos para la interfaz. Aplicar los filtros básicos en el modo predeterminado y las reglas serializadas en los modos avanzado y por comandos.
- Mantener la empresa activa y `stockId` en el alcance común. Usar la misma condición al consultar las filas y calcular el total.
- Conservar los parámetros de ambos modos en la URL para recuperar los filtros al volver a su modo.
