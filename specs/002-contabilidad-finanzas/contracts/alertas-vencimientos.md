# Contrato de Alertas de Vencimientos de Pagos

## Propósito

Definir las alertas informativas del panel del Tesorero para la Historia de Usuario 17 (FR-190 a FR-213, SC-076 a SC-087).

## Forma de los Datos

```js
AlertaPago = {
  categoria: "vencido" | "venceEstaSemana",
  cantidad,
  totalCentavos,
  detalles: [{ pagoId, entidad, montoCentavos, fechaVencimiento }],
  adicionales
}

SemanaReferencia = { inicioLunes, finDomingo }
```

## API

- `semanaReferencia(fechaReferencia)`: devuelve el intervalo lunes-domingo que contiene la fecha.
- `alertasDeVencimientos(pagos, entidades, fechaReferencia = fechaHoyISO())`: devuelve `vencidos` y `venceEstaSemana`.
- `formatearAlerta(alerta)`: convierte totales con `formatearCLP` y fechas visibles a `dd/mm/aaaa` con los formateadores compartidos.

`fechaReferencia` es siempre la fecha actual del sistema; no existe una fecha fija de semilla.

## Puntos de Montaje

| Elemento | Selector | Contenido |
|---|---|---|
| Alertas del Tesorero | `[data-alertas-tesorero]` | Contenedor de ambas alertas |
| Alerta vencidos | `[data-alerta-vencidos]` | Cantidad, total y detalles |
| Alerta semanal | `[data-alerta-semanal]` | Cantidad, total y detalles |
| Sin alertas | `[data-sin-alertas]` | Mensaje o alerta oculta sin cifras engañosas |

## Comportamiento

- Solo pagos con `status = pendiente`; se excluyen `pagado` y `anulado`, y no se usa un booleano de anulación.
- El estado vencido se determina automáticamente por fecha de vencimiento, sin persistirse.
- `vencido`: fecha de vencimiento anterior a la fecha actual del sistema.
- `venceEstaSemana`: entre la fecha actual del sistema y el domingo de la semana actual, inclusive.
- Las categorías son mutuamente excluyentes.
- Hasta tres detalles y contador `+N más` cuando existan más pagos.
- Se recalculan al iniciar sesión, al volver al panel y al actualizar pagos.
- `TDE-002` en `data-model.md` incluye el cobro pendiente `COB-1003` con vencimiento `2026-12-04` para demostrar "vence esta semana" cuando la fecha actual del sistema cae en la semana que contiene esa fecha; su importe exacto se toma solo de esa tabla.
- `TDE-002` asigna un tercero de ejemplo a cada pago o cobro: `COB-1001` → Constructora Andes SpA, `PAG-1001` → Servicios del Sur SpA, `PAG-1002` → Servicios del Pacífico Ltda., `COB-1002` → Comercial Andino Ltda., `PAG-1003` → Arriendos Metropolitanos SpA y `COB-1003` → Ingeniería Costera S.A. Cada detalle de alerta resuelve `entidad` desde la relación `entity_id`; para estos datos nunca se muestra «—» ni «Sin entidad».
- Sin enlaces ni `data-action` que abran "Pagos y cobros".

## Restricciones

- Solo para Tesorero.
- Sin nueva opción de menú ni acceso duplicado.
- Sin importes en punto flotante ni fechas parseadas de forma distinta al resto del módulo.
