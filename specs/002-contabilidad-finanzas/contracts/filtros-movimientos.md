# Contrato de Filtros de Asientos y Pagos

## Propósito

Definir los filtros locales de listados para la Historia de Usuario 20 (FR-254 a FR-283 y FR-373 a FR-382, SC-110 a SC-121 y SC-165 a SC-169).

## Forma de los Datos

```js
FiltroMovimientos = {
  fechaDesde: "YYYY-MM-DD" | null,
  fechaHasta: "YYYY-MM-DD" | null,
  cuentaId: string | null,
  montoDesde: number | null,
  montoHasta: number | null,
  montoMin?: number | null,
  montoMax?: number | null,
  estado: "todos" | string,
  texto: string | null,
  tipoPago: "" | "pago" | "cobro" | null,
  entidadId: string | null
}

ListadoFiltrado = { registros: [], errores: {}, totalCentavos, sinResultados: boolean }
```

Los montos se capturan en CLP pero se comparan como enteros en centavos. `montoMin` y `montoMax` son alias admitidos por la vista para `montoDesde` y `montoHasta`. `texto`, `tipoPago` y `entidadId` son opcionales y significan ausencia de filtro cuando están vacíos.

## API

- `filtrarAsientosDetallado(asientos, filtro)`: API canónica; aplica fecha contable, líneas por cuenta, total del asiento, estado y texto normalizado; devuelve `ListadoFiltrado`.
- `filtrarPagosDetallado(pagos, filtro)`: API canónica; aplica fecha del movimiento, cuenta del asiento relacionado, monto, estado visible y texto normalizado; devuelve `ListadoFiltrado`.
- La vista de pagos aplica `tipoPago` y `entidadId` sobre el resultado de `filtrarPagosDetallado()` antes de renderizar y contabilizar.
- `filtrarAsientos(asientos, filtro)` y `filtrarPagos(pagos, filtro)`: envoltorios de compatibilidad que devuelven solo `registros`.
- `validarFiltro(filtro)`: verifica fechas ISO reales, montos no negativos y rango `desde <= hasta`.
- `limpiarFiltros()`: restaura el estado sin filtros.
- `mostrarTotalResultados(id, cantidad, totalCentavos)`: presenta `${cantidad} registro(s) · ${formatearCLP(totalCentavos || 0)}` en el contador del listado.

Cuando `validarFiltro()` falla, las APIs canónicas no aplican el filtro inválido: devuelven el listado de entrada sin activar `sinResultados`. La interfaz conserva el último filtro válido mientras muestra el mensaje de error.

## Puntos de Montaje

| Elemento | Selector | Contenido |
|---|---|---|
| Filtros de asientos | `[data-filtros-asientos]` | Controles del listado de asientos |
| Filtros de pagos | `[data-filtros-pagos]` | Controles del listado de pagos y cobros |
| Filtro de cuentas | `#cuentas-filtro` | Texto de "Código, nombre o tipo" |
| Filtro de periodos | `#periodos-filtro` | Texto de "Nombre o estado" |
| Filtro textual de asientos | `#asientos-filtro` | Texto de "Número o concepto" |
| Filtro textual de pagos | `#pagos-filtro-texto` | Texto de "Número, método o nota" |
| Filtro de tipo de pago | `#pagos-filtro-tipo` | `pago`, `cobro` o ausencia de filtro |
| Filtro de entidad | `#pagos-filtro-entidad` | Cliente o proveedor, o ausencia de filtro |
| Contador de asientos | `#asientos-total-resultados` | `N registro(s) · $total` |
| Contador de pagos | `#pagos-total-resultados` | `N registro(s) · $total` |
| Listado filtrado | `[data-listado-filtrado]` | Registros resultantes |
| Error de filtro | `[data-error-filtro]` | Mensaje para rangos inválidos |
| Estado vacío | `[data-estado-vacio-filtro]` | Mensaje cuando no hay coincidencias |

## Comportamiento

- Todos los criterios activos se combinan con AND; fechas y montos son inclusivos.
- `Todos` es la selección inicial de estado y significa ausencia de filtro; lo mismo aplica a las opciones vacías de tipo y entidad.
- Los textos se normalizan eliminando tildes y uniformando mayúsculas antes de comparar.
- Los pagos sin asiento relacionado no coinciden al filtrar por cuenta.
- Un rango inválido muestra mensaje claro y no aplica el filtro.
- Limpiar filtros restaura todos los registros permitidos para el rol.
- El contador usa la cantidad de registros resultantes y su total en centavos; sin resultados muestra `0 registro(s) · $0`.
- Los filtros son locales, no persisten y no crean búsqueda global ni menú adicional.

## Restricciones

- No modificar registros financieros ni totales originales.
- No duplicar el control de estado de pagos; el filtro existente lo sustituye.
- No mostrar filtros de listados sin permiso.
