## Decisions

Los componentes de la orden comparten la consulta de recepción de la página actual. El servicio lee el estado, las partidas, los lotes y el historial en la misma instantánea. Al confirmar se invalida esa consulta y se conserva el foco en la confirmación.
