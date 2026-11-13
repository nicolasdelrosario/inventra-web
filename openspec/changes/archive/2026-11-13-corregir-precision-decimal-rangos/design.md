# Design

## Context

`DataTableRangeFilter` comparte los campos de rango entre filtros avanzados y por comandos. Actualmente formatea números con agrupación local y cero decimales, aunque filtros monetarios reciben soles decimales y el servidor convierte esos valores a céntimos.

## Goals / Non-Goals

**Goals:** conservar valores numéricos editables y su precisión decimal en ambos tipos de filtro.

**Non-Goals:** cambiar la conversión a céntimos, límites de dominio, consultas ni estilos fuera de este control.

## Decisions

- Representar el valor inicial del campo como una cadena numérica canónica, sin agrupadores localizados ni redondeo visual; el navegador puede mostrarlo según su control nativo.
- Permitir pasos decimales en el input, conservando los límites `min` y `max` existentes. Alternativa descartada: cambiar límites o validación del servidor, que no resuelve el redondeo de presentación.
- Añadir una prueba unitaria para valores enteros, decimales, vacíos e inválidos y verificar ambos usos del componente en navegador.

## Risks / Trade-offs

- La presentación no conservará ceros decimales finales (`12.50` puede normalizarse a `12.5`), pero conservará exactamente el valor numérico. El usuario puede seguir editándolo como decimal.
- [Riesgo] cambiar el paso podría permitir introducir decimales en rangos enteros → mantener límites y validación actuales; comprobar cantidades enteras y filtros monetarios.

## Migration Plan

Sin migración de datos ni API. Revertir el cambio de presentación permite volver al formato previo sin afectar valores almacenados.
