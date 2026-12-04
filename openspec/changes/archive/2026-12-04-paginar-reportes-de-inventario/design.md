# Design

Una consulta ordenada sirve a la vista y a la descarga. La pantalla consulta 26 filas desde la posición correspondiente para mostrar hasta 25 y detectar si hay otra página. El CSV consulta desde la primera fila y conserva la detección de truncamiento del exportador existente.

La URL conserva los filtros aplicados al avanzar o volver. La consulta del CSV se genera solo con esos filtros. Las acciones de paginación usan enlaces, pueden envolver en móvil y llevan el foco visual a los resultados.

La tabla dispone de una región enfocada por teclado que controla el desplazamiento horizontal. Una indicación breve se muestra junto al borde de la tabla en pantallas angostas.
