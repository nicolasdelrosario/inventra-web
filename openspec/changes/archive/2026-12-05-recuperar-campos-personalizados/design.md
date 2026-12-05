## Decisions

- Comparar los valores finales con los valores iniciales del formulario. Enviar `null` para quitar un valor guardado explícitamente y omitir los valores intactos.
- Canonizar los UUID antes de consultar y escribir. Validar todas las definiciones de la empresa antes de aplicar los cambios en la transacción del producto.
- Bloquear las definiciones consultadas contra el borrado mientras se guardan valores. Devolver un conflicto identificable si ya no están disponibles.
- Consultar de nuevo las definiciones al recibir ese conflicto. Mostrar una acción en la sección de campos personalizados para quitar del borrador los valores de las definiciones retiradas y dejar los demás datos listos para guardar.
