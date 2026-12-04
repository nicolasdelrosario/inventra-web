## Context

La hoja ofrece dos tareas distintas. El formulario guarda datos de un producto y el administrador cambia las definiciones de toda la empresa.

## Decisions

- Separar los formularios en un panel plegable para que Enter actúe sobre el formulario donde se encuentra el foco. Colocar los valores opcionales después de los datos principales del producto.
- Reutilizar los controles de la biblioteca de interfaz y distribuir los botones en filas que puedan ajustarse al ancho disponible. Usar el ancho completo de la hoja en móvil.
- Usar el estado de mutación de React Query para impedir envíos duplicados, mostrar el resultado y actualizar las definiciones que usa el formulario de valores.
- Al eliminar correctamente una definición, retirar su entrada del borrador del producto para evitar enviarla como un campo vigente.
