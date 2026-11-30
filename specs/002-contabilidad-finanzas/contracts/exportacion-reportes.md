# Contrato de Exportación de Reportes a PDF y Excel

## Propósito

Definir la descarga de reportes financieros y de "Movimientos por Periodo" para la Historia de Usuario 19 (FR-230 a FR-253 y FR-383 a FR-387, SC-098 a SC-109 y SC-170 a SC-171).

## Forma de los Datos

```js
ModeloExportacion = {
  empresa: "Comercial Los Andes SpA",
  reporte: "libroMayor" | "balanceComprobacion" | "estadoResultados" | "balanceGeneral" | "movimientos",
  periodo,
  fechaGeneracion,
  filas: [],
  totales: {},
  vacio: boolean,
  valido: boolean,
  advertencias: []
}
```

## API

- `REPORTES_EXPORTABLES`: catálogo inmutable con `libroMayor`, `balanceComprobacion`, `estadoResultados`, `balanceGeneral` y `movimientos`.
- `ETIQUETAS_REPORTES.movimientos`: etiqueta visible "Movimientos por Periodo".
- `ETIQUETAS_TOTALES` y `etiquetaTotal(clave)`: traducen las claves internas de totales a etiquetas legibles («Saldo inicial», «Débitos», «Créditos», «Saldo final» y equivalentes); nunca se exporta una clave interna como texto visible.
- `construirModeloExportacion(reporte, periodo, datos)`: crea el único modelo usado por pantalla y archivos.
- `exportarPDF(modelo)`: descarga un PDF mínimo vanilla con encabezado, filas y totales.
- `exportarExcel(modelo)`: descarga un archivo SpreadsheetML `.xls` con el mismo contenido.
- `nombreArchivo(modelo)`: `Comercial-Los-Andes-SpA_<reporte>_<periodo>.{pdf,xls}`.
- Para `movimientos`, las columnas son Fecha, Concepto, Cuenta, Débito y Crédito.

## Puntos de Montaje

| Elemento | Selector | Contenido |
|---|---|---|
| Exportar PDF | `[data-exportar-pdf]` | Botón dentro del reporte visible |
| Exportar Excel | `[data-exportar-excel]` | Botón dentro del reporte visible |
| Advertencia de exportación | `[data-advertencia-exportacion]` | Mensaje cuando el reporte no es válido |

## Comportamiento

- Los botones aparecen solo para roles con acceso a "Reportes financieros".
- Los archivos incluyen nombre exacto de la empresa, periodo, fecha de generación y totales aplicables.
- La fecha de generación y cualquier fecha visible en filas o encabezados usa `dd/mm/aaaa`; si se muestra hora, usa `dd/mm/aaaa hh:mm`.
- Solo se exporta el periodo seleccionado en el reporte; los archivos no mezclan movimientos de otros periodos.
- Las cifras exportadas coinciden exactamente con las mostradas en pantalla.
- Los totales exportados usan las etiquetas legibles de `ETIQUETAS_TOTALES`; las claves internas `saldoInicial`, `debitos`, `creditos` y `saldoFinal` no aparecen en el PDF ni en el Excel.
- Un reporte vacío válido se exporta con totales en cero y texto "Sin movimientos".
- Un reporte con descuadre bloquea la exportación y muestra la advertencia.
- "Movimientos por Periodo" usa el mismo modelo, permisos, periodo y validación que los reportes financieros.
- La descarga usa `Blob` y `URL.createObjectURL`, con liberación posterior de la URL.
- Exportar no modifica datos, filtros, periodos ni auditoría.

## Restricciones

- Sin librerías de runtime, backend ni nuevas opciones de menú.
- Sin regenerar el modelo desde el DOM ni releer `sessionStorage` en el handler.
- Este alcance ofrece solo PDF y Excel; NO DEBE ofrecer CSV ni HTML.
