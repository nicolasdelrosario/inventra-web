# Proposal

## Why

El alta de opciones valida la longitud antes de recortar espacios y puede almacenar nombres o valores vacíos. La generación usa esos valores y presenta combinaciones incompletas. Los nombres de opción repetidos producen errores de base de datos que la hoja no puede explicar.

## What Changes

- Validar el contenido de los nombres y valores después de recortar espacios y detectar repeticiones en la lista.
- Convertir el conflicto de nombre de opción en un mensaje recuperable en la hoja.
- Identificar las opciones y los valores vacíos ya guardados. Permitir completar la opción sin cambiar las referencias de variantes existentes.
- Excluir valores vacíos de la generación, avisar cuando se excluyan y explicar qué hacer si alguna opción necesita valores.

## Capabilities

### New Capabilities

### Modified Capabilities

- `operaciones-inventario`: validar las opciones de producto y sus valores antes de guardarlos o usarlos en la generación.

## Impact

Afecta la validación de opciones, su presentación y el diálogo y la API de generación. Las opciones ya guardadas se corrigen desde la ficha. Las reglas de existencias, lotes y movimientos quedan fuera del alcance.
