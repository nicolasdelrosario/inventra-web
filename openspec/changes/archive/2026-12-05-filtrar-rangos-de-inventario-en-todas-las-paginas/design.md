## Context

Las tablas reciben filas paginadas y filtradas. Sus valores de facetas no representan todo el listado. Los rangos se guardan como dos valores que admiten un extremo vacío.

## Decisions

- Reutilizar los campos del editor numérico en los tres modos. Mostrar los límites guardados en la URL y actualizar cada extremo por separado.
- Quitar el deslizador basado en las filas visibles y conservar la vista previa y la acción de limpiar. Usar «Desde» y «Hasta» como etiquetas de los campos del rango.
- Aplicar las mismas comparaciones desde los servicios y el filtro avanzado. Usar parámetros enteros para los valores que caben en el tipo de las columnas. Usar parámetros numéricos para los demás límites y enviar los importes como céntimos.
