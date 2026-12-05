## Decisions

- Validar el estado del proveedor dentro de la transacción que guarda el vínculo. Usar un bloqueo compartido de la fila para coordinar el estado con una desactivación concurrente.
- Leer el vínculo bajo bloqueo en la edición. Aplicar la selección explícita si corresponde o mantener el proveedor vigente si la solicitud solo contiene condiciones comerciales.
- Mostrar «Inactivo» junto al proveedor asociado y en la hoja de sus condiciones. El formulario de proveedores explica el efecto de desactivar.
- Asociar cada hoja de edición a su propio registro y devolver el foco a la acción del proveedor al cerrar.
- Coordinar el cierre de la hoja con la actualización de la tabla para cargar los datos guardados al volver a editar.
- Dejar que la hoja gestione la modalidad tras abrirla desde el menú de fila. Aplicar el ajuste al menú compartido por proveedores, opciones y variantes de la ficha de producto.
