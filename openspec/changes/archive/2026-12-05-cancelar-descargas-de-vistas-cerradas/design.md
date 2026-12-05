# Design

Cada control conserva la señal de su solicitud de descarga hasta finalizar. Al desmontar la vista que la inició, se abortan las solicitudes que admiten cancelación y se descartan los resultados pendientes. La acción de servidor de CSV puede completar su consulta, pero su resultado se ignora tras cerrar la tabla.
