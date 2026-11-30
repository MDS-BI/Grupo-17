# Contrato de Cierre de Periodo Contable

## Propósito

Definir el cierre de periodos y el bloqueo transversal de escrituras para la Historia de Usuario 14 (FR-127 a FR-147, SC-044 a SC-053).

## Forma de los Datos

```js
PeriodoContable = {
  id, name, startDate, endDate,
  status: "abierto" | "cerrado",
  createdAt, updatedAt
}

MensajePeriodoCerrado = "El periodo está cerrado y no permite registrar ni modificar movimientos."
```

## API

- `cerrarPeriodo(periodoId, sesion)`: valida sesión Administrador financiero, existencia del periodo, estado abierto y confirmación aplicada; escribe `status = "cerrado"` y `updatedAt`.
- `periodoPorFecha(fecha, periodos)`: devuelve el periodo que contiene la fecha.
- `periodoAbiertoPorFecha(fecha, periodos)`: devuelve `true` solo si existe periodo y está abierto.
- `validarEscrituraPeriodo(fechaOriginal, fechaNueva, periodos)`: bloquea si alguna fecha cae en un periodo cerrado.

## Puntos de Montaje

| Elemento | Selector | Contenido |
|---|---|---|
| Acción de cierre | `[data-cerrar-periodo]` | Visible solo para Administrador financiero en periodos abiertos; ausente en periodos cerrados |
| Acción de edición | `[data-accion-tabla="editar"]` | Visible solo en periodos abiertos según permiso; ausente en periodos cerrados |
| Confirmación | `[data-confirmar-cierre]` | Mensaje claro; cancelar no modifica datos |
| Estado del periodo | `[data-estado-periodo]` | `abierto` o `cerrado`; en `cerrado` es el único contenido de la columna de acciones |
| Mensaje de bloqueo | `[data-periodo-cerrado]` | Texto en español al intentar escribir |

## Comportamiento

- Las fechas de inicio, término y cualquier fecha de cierre visible usan `dd/mm/aaaa`; la persistencia conserva ISO.
- El cierre aplica a todos los roles, incluido el Administrador financiero.
- Bloquea altas, ediciones, eliminaciones, anulaciones, cambios de estado y cambios de fecha de asientos y pagos.
- La validación se ejecuta en la capa de escritura, no solo deshabilitando controles.
- Un formulario abierto antes del cierre vuelve a validar al guardar.
- Los listados y reportes históricos permanecen disponibles sin acciones de modificación.
- En la tabla de periodos, una fila `cerrada` no contiene "Editar" ni "Cerrar"; solo muestra el estado cerrado, según `contracts/acciones-tabla-estado.md`.
- El estado cerrado es definitivo y solo se consulta; no existe reapertura en este alcance. Cerrar dos veces o sin periodo seleccionado muestra un mensaje claro.
- Los periodos deben cerrarse en orden cronológico: no se puede cerrar un periodo si existe un periodo anterior abierto.

## Restricciones

- El cierre no altera registros financieros ni totales.
- La semilla se rige por `TDE-002` en `data-model.md`: incluye movimientos históricos en 2026-07, 2026-08 y 2026-09 y mantiene abiertos con movimientos los periodos 2026-10 y 2026-11.
- La regla de no modificar periodos cerrados aplica solo a operaciones normales del usuario; "Cargar datos de ejemplo" y "Restablecer datos" reemplazan todo el conjunto de demostración, incluidos los periodos cerrados y sus movimientos históricos.
- Sin nueva opción de menú derivada del cierre.
