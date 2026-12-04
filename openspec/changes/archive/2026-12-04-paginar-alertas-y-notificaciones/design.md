## Decisions

- Reconciliar antes de leer la lista. Calcular el total general, el total personal sin leer y la página en la misma instantánea de PostgreSQL. Usar fecha de activación e identificador para ordenar antes de aplicar el límite.
- Las páginas y el filtro viven en la URL. Los enlaces conservan el filtro y vuelven a la primera página al cambiar de filtro. El servicio acota una página fuera de rango al conjunto actual para recuperarse cuando se lee la última alerta de una página.
- Mantener el contador de la campana y la lectura colectiva en el alcance completo de la empresa. Las filas usan divisores y controles compartidos para seguir la jerarquía del panel.
