# Proposal

## Why

La restricción de unicidad de lotes rechaza números repetidos en una misma posición, pero el formulario muestra un fallo genérico y transitorio. En móvil, corregirlo también se dificulta porque los controles carecen de etiquetas asociadas y la hoja de edición no identifica la posición.

## What Changes

- Responder con HTTP 409 cuando el número ya existe para la misma empresa, producto, variante y almacén. Mostrar la causa junto a la acción de guardar y permitir corregir el borrador.
- Asociar las etiquetas y errores con sus controles, aprovechar el ancho móvil y mostrar la posición al editar.
- Abrir cada edición con los datos guardados del lote seleccionado después de cancelar otra edición.

## Capabilities

### Modified Capabilities

- `ciclo-lotes` incorpora la recuperación al crear o editar un lote con número repetido.

## Impact

Servicio de lotes, hojas de creación y edición y pruebas de integración. Quedan fuera del alcance la restricción de unicidad de la base de datos, las reglas de fechas y la asignación de existencias.
