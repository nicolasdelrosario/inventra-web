# Diseño

La transición vive en el `CollapsibleContent` de Radix, aprovechando sus variables de altura animable; entrada de 200 ms con desaceleración natural y salida más rápida. La flecha rota con la misma curva y duración. `motion-reduce:transition-none` elimina movimiento si el usuario lo solicita. No se agrega dependencia ni se cambia el estado controlado que ya garantiza exclusividad.
