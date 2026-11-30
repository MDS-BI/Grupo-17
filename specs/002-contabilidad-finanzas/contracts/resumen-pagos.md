# Contrato de Resumen de Pagos por Estado

## Propósito

Definir la interfaz entre `Pago`, la pantalla "Pagos y cobros" y el resumen por estado introducido por la Historia de Usuario 12 (FR-088 a FR-101).

## Forma de los Datos

```js
// EstadoPagoPersistido (único campo Pago.status)
"pendiente" | "pagado" | "anulado"

// EstadoPago (derivado, no persistido)
"pendiente" | "pagado" | "vencido" | "anulado"

// ResumenPagos
{
  pendiente: { cantidad: number, totalCentavos: number },
  pagado: { cantidad: number, totalCentavos: number },
  vencido: { cantidad: number, totalCentavos: number }
}

// Con la semilla cargada, los valores se derivan de TDE-002 en data-model.md.

// FiltroEstadoPago
"todos" | "pendiente" | "pagado" | "vencido" | "anulado"
```

`Pago.status` se persiste como `pendiente`, `pagado` o `anulado` en un único campo de estado. El estado `vencido` se asigna automáticamente en lectura cuando `status = pendiente` y `fechaVencimiento` es anterior a la fecha actual del sistema inyectada como `fechaActual = fechaHoyISO()`. No existen `Pago.anulado` ni `Pago.anuladoEn`. `fechaVencimiento` debe ser igual o posterior a `date`; de lo contrario se rechaza con "La fecha de vencimiento no puede ser anterior a la fecha del pago o cobro." Los importes exactos de la semilla, incluidos `COB-1002`, `PAG-1003` y `COB-1003`, se toman solo de `TDE-002` en `data-model.md`; este contrato no fija cantidades ni totales propios.

## API

- `calcularEstadoPago(pago, fechaActual = fechaHoyISO())`: devuelve `anulado`, `pagado`, `vencido` o `pendiente`.
- `resumirPagos(pagos, fechaActual = fechaHoyISO())`: agrupa por `EstadoPago` y devuelve `cantidad` y `totalCentavos` para `pendiente`, `pagado` y `vencido`, aunque alguno esté vacío; excluye `anulado` de totales vigentes.
- `filtrarPagos(pagos, filtro, fechaActual = fechaHoyISO())`: devuelve los pagos del estado seleccionado; `todos` no filtra y `anulado` usa el valor persistido.
- `marcarPagado(pagoId)`: cambia `status` a `pagado` y devuelve el pago actualizado.
- `marcarAnulado(pagoId)`: cambia `status` a `anulado` y devuelve el pago actualizado, sin crear un booleano ni una marca de anulación separada.
- `formatearResumen(resumen)`: usa `formatearCLP` para los totales sin alterar los centavos.

## Puntos de Montaje

| Elemento | Selector | Contenido |
|---|---|---|
| Resumen | `[data-resumen-pagos]` | Tres tarjetas con cantidad y total en CLP |
| Filtro | `[data-filtro-estado]` | Opciones `Todos`, `Pendiente`, `Pagado`, `Vencido` |
| Listado | `[data-lista-pagos]` | Pagos resultantes del filtro |
| Estado vacío del resumen | `[data-estado-vacio-resumen]` | Mensaje cuando no hay pagos registrados |
| Estado vacío del filtro | `[data-estado-vacio-filtro]` | Mensaje cuando el filtro no produce resultados |

Cada tarjeta incluye `data-estado` y `data-total-centavos`. Cada fila incluye `data-pago-id` y `data-estado-pago`.

| Elemento | Selector | Contenido |
|---|---|---|
| Acciones por fila | `[data-acciones-tabla]` | Botones definidos en `contracts/acciones-tabla-estado.md`: `pendiente`/`vencido` muestran Editar, Marcar pagado, Anular e Historial; `pagado`/`anulado` muestran Ver detalle e Historial |

## Comportamiento

- Las fechas de movimiento y vencimiento visibles en tarjetas, listados y detalles usan `dd/mm/aaaa`; las comparaciones siguen usando ISO.
- La selección inicial del filtro es `todos`.
- Al aplicar un filtro, el listado se actualiza de inmediato y el estado elegido queda destacado.
- Los tres totales del resumen permanecen visibles al filtrar.
- Las cantidades y totales del resumen deben coincidir exactamente con el listado filtrado y, con la semilla cargada, con los registros derivados de `TDE-002`.
- Un pago que pasa a `pagado` se mueve del estado anterior al de pagado de forma inmediata.
- Si no hay pagos, el resumen muestra ceros y un mensaje de estado vacío.
- Si un filtro no tiene resultados, se muestra un mensaje específico sin ocultar el resumen.
- El filtro `anulado` lista los pagos con `status = anulado`, pero el resumen de totales vigentes sigue mostrando solo pendiente, pagado y vencido.
- El resumen y el filtro solo existen dentro de "Pagos y cobros" para Administrador financiero y Tesorero.

## Eventos

- `pagos:estado-cambiado` con `detail = { pagoId, estadoAnterior, estadoNuevo }`.
- `pagos:filtro-cambiado` con `detail = { filtro }`.
- Al recibir cualquiera de los dos eventos, la pantalla recalcula resumen y listado desde el estado de la sesión, sin recargar.

## Restricciones

- Sin nueva opción de menú ni botón duplicado que abra la misma pantalla.
- Sin importes crudos con aritmética de punto flotante en la vista.
- Sin persistir `vencido`, sin booleano `anulado`, sin campo `anuladoEn` y sin cachés del resumen.
- Sin acceso para roles sin permiso en `pagos`.
