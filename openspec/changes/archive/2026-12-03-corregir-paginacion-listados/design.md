## Context

Los listados interpretan parámetros de la URL en el servidor con nuqs y usan su propio estado de tabla en el cliente. El acceso a resultados filtrados completos usa el mismo servicio con un límite interno superior al de una página interactiva.

## Decisions

- Leer solo enteros positivos en página y tamaño. Usar la página 1 y el tamaño predeterminado ante entradas inválidas, limitar páginas interactivas a 100 filas y mantener el desplazamiento dentro del rango entero seguro. Aplicar el límite interno de exportación después de leer los parámetros del listado.
- Usar la URL como origen del estado de los filtros sencillos. Enviar los cambios de filtros y el reinicio de página juntos. Agrupar escrituras mientras se edita texto.
- Completar la ordenación de listados con el identificador único de la fila. Kardex conserva su orden de secuencia predeterminado y desempata por identificador al aplicar un orden manual.
- Diferenciar la ausencia de coincidencias de una página fuera de rango. Ofrecer un botón para abrir la última página disponible con los filtros activos.
