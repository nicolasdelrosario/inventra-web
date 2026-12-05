## Context

El servidor recorta espacios después de validar la longitud. Se pueden guardar valores vacíos incluso si ya se usan en variantes. El generador cruza todos los valores y hereda el problema en los nombres, los SKU y las referencias de las combinaciones.

## Decisions

- Validar el nombre y los valores después de recortar espacios. Comparar valores con su texto normalizado y mantener la distinción entre mayúsculas y minúsculas. Usar la restricción única del nombre para resolver conflictos simultáneos dentro del mismo producto.
- Aceptar un valor vacío en la edición solo cuando ya pertenece a la opción. Mantener su identidad y el rechazo al eliminarlo mientras existan referencias. Dar nombres visibles a los registros vacíos para poder localizarlos y corregirlos.
- Construir la vista previa con los valores que tienen contenido. Si alguna opción queda sin valores utilizables, pedir que se complete antes de generar. La API de generación rechaza una tanda que contiene una referencia vacía antes de crear variantes.

## Trade-offs

La conservación de valores vacíos se mantiene en la edición manual de datos existentes. La generación colectiva exige valores utilizables para sus nuevas combinaciones y conserva su límite de 100 variantes.
