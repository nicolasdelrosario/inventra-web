## Context

Los datos opcionales admiten nulos en PostgreSQL. Los campos de texto envían cadenas vacías al borrarlos y el correo y el RUC tienen restricciones de unicidad en la base de datos.

## Decisions

- Compartir las reglas de alta y edición. Recortar los campos de texto antes de validarlos y convertir los opcionales vacíos en nulos. La edición parcial conserva los valores omitidos.
- Traducir las restricciones de RUC y correo de PostgreSQL en errores corregibles. La base de datos garantiza la unicidad durante escrituras simultáneas.
- Mostrar el aviso de error junto a la acción de guardar y mantener el foco durante el envío. Tras guardar, actualizar el formulario con los valores confirmados.
