# Contrato de Filtros por Página

## Propósito

Definir los filtros locales de cada listado para la Historia de Usuario 20 y los requisitos precisados en FR-373 a FR-411 y SC-165 a SC-197. Cada pantalla expone solo los filtros que corresponden a sus datos; no existe una búsqueda global.

## Forma de los Datos

```js
FiltroCuentas = { texto, tipo, estado }

FiltroPeriodos = { texto, estado }

FiltroAsientos = {
  texto,
  estado,
  periodo,
  fechaDesde: "YYYY-MM-DD" | null,
  fechaHasta: "YYYY-MM-DD" | null
}

FiltroPagos = {
  texto,
  tipoPago: "" | "pago" | "cobro" | null,
  estado,
  fechaDesde: "YYYY-MM-DD" | null,
  fechaHasta: "YYYY-MM-DD" | null
}

FiltroReportes = { periodo }

ListadoFiltrado = { registros: [], errores: {}, totalCentavos, sinResultados: boolean }
```

Los rangos de fecha se capturan en `dd/mm/aaaa`, se convierten a ISO antes de comparar y son inclusivos. El texto se compara sin distinción de mayúsculas ni tildes. Un control vacío o con la opción inicial significa ausencia de filtro.

## API

- `filtrarCuentas(cuentas, filtro)`: aplica `texto` solo a `code` y `name`, además de `type` y `status`; NO aplica fechas y devuelve `ListadoFiltrado`.
- `filtrarPeriodos(periodos, filtro)`: aplica `texto` solo a `name` y además `status`; NO aplica fechas y devuelve `ListadoFiltrado`.
- `filtrarAsientosDetallado(asientos, filtro)`: aplica `texto` a `series`-`folio` o `concept`, además de `status`, `period_id` y el rango inclusivo de `date`; devuelve `ListadoFiltrado`.
- `filtrarPagosDetallado(pagos, entidades, filtro, fechaActual = fechaHoyISO())`: aplica `texto` a `numero`, al nombre del tercero vinculado y a `notes`, además de tipo, estado visible y rango inclusivo de la fecha del movimiento; devuelve `ListadoFiltrado`.
- `filtrarReportes(reportes, filtro)`: devuelve solo el reporte del periodo seleccionado.
- `filtrarAsientos(asientos, filtro)` y `filtrarPagos(pagos, entidades, filtro, fechaActual = fechaHoyISO())`: envoltorios de compatibilidad que devuelven solo `registros`.
- `validarFiltro(filtro)`: verifica fechas ISO reales y rango `desde <= hasta`.
- `limpiarFiltros()`: restaura el estado sin filtros de la pantalla correspondiente.
- `mostrarTotalResultados(id, cantidad, totalCentavos)`: presenta `${cantidad} registro(s) · ${formatearCLP(totalCentavos || 0)}` en el contador de asientos o pagos.
- `renderizarResultadoFiltrado(resultado, { mostrarMonto })`: con `mostrarMonto: false` presenta solo `${cantidad} registro(s)`; se usa en cuentas y periodos. Asientos y pagos conservan el monto.

Cuando `validarFiltro()` falla, las APIs no aplican el filtro inválido: devuelven el listado de entrada sin activar `sinResultados`. La interfaz conserva el último filtro válido mientras muestra el mensaje de error.

## Puntos de Montaje

| Elemento | Selector | Contenido |
|---|---|---|
| Filtros de cuentas | `#cuentas-filtro`, `#cuentas-filtro-tipo`, `#cuentas-filtro-estado` | Texto de "Código o nombre", tipo y estado; sin fechas |
| Filtros de periodos | `#periodos-filtro`, `#periodos-filtro-estado` | Texto de "Nombre" y estado; sin fechas |
| Filtros de asientos | `#asientos-filtro`, `#asientos-filtro-estado`, `#asientos-filtro-periodo`, `#asientos-filtro-desde`, `#asientos-filtro-hasta` | Texto de "Número o glosa", estado, periodo y rango de fechas |
| Filtros de pagos y cobros | `#pagos-filtro-texto`, `#pagos-filtro-tipo`, `#pagos-filtro-estado`, `#pagos-filtro-desde`, `#pagos-filtro-hasta` | Texto de "Número, tercero o nota", tipo, estado y rango de fechas |
| Pestañas de reporte | `[data-reportes-tabs]` | Único selector de reporte: Libro Mayor, Balance de Comprobación, Estado de Resultados y Balance General |
| Selector de periodo de reportes | `[data-selector-periodo]` | Único selector de periodo (`#selector-periodo-resumen`) cuyo reporte se consulta y exporta |
| Contador de cuentas | `[data-resultado-filtros]` de cuentas | Solo `N registro(s)`, sin importe |
| Contador de periodos | `[data-resultado-filtros]` de periodos | Solo `N registro(s)`, sin importe |
| Contador de asientos | `#asientos-total-resultados` | `N registro(s) · $total` |
| Contador de pagos | `#pagos-total-resultados` | `N registro(s) · $total` |
| Listado filtrado | `[data-listado-filtrado]` | Registros resultantes |
| Error de filtro | `[data-error-filtro]` | Mensaje para rangos inválidos |
| Estado vacío | `[data-estado-vacio-filtro]` | Mensaje cuando no hay coincidencias |

## Comportamiento

- Todos los criterios activos de una misma pantalla se combinan con AND; los rangos de fecha son inclusivos.
- Cuentas solo se filtran por código o nombre, tipo y estado; no muestran filtros de fecha.
- Periodos solo se filtran por nombre y estado; no muestran filtros de fecha.
- Asientos se filtran por número o glosa, estado, periodo y rango de fechas.
- Pagos y cobros se filtran por número, tercero o nota, tipo, estado y rango de fechas; no existe `#pagos-filtro-entidad`.
- Reportes financieros usan pestañas como único selector de reporte y un único selector de periodo contable; no muestran el selector «Reporte financiero» ni el bloque «Periodo / Todos los periodos / Aplicar filtros / Limpiar». El resto de tarjetas, tablas y gráficas del resumen financiero se calcula solo para ese periodo.
- `Todos` es la selección inicial de estado y significa ausencia de filtro; lo mismo aplica a las opciones vacías de tipo y periodo.
- Los textos se normalizan eliminando tildes y uniformando mayúsculas antes de comparar.
- El filtro por tercero de pagos usa el nombre de la entidad vinculada al pago, sin selector de entidad separado.
- Un rango inválido muestra mensaje claro y no aplica el filtro.
- Limpiar filtros restaura todos los registros permitidos para el rol en esa pantalla.
- El contador de asientos y pagos usa la cantidad de registros resultantes y su total en centavos; sin resultados muestra `0 registro(s) · $0`. Los contadores de cuentas y periodos usan solo la cantidad y muestran `0 registro(s)` sin importe.
- Los filtros son locales, no persisten y no crean búsqueda global ni menú adicional.

## Restricciones

- No modificar registros financieros ni totales originales.
- No duplicar el control de estado de pagos; el filtro existente lo sustituye.
- No mostrar filtros de listados sin permiso.
- No añadir filtros de fecha a cuentas ni periodos, ni filtros de monto o entidad a pagos.
