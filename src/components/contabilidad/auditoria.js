import { formatearFechaHoraEvento, puedeConsultarAuditoria } from '../../contabilidad/auditoria.js';
import { renderizarMensaje } from '../alertas.js';
import { escapeHtml, renderizarOpciones } from '../utiles.js';

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

function texto(valor) {
  return String(valor ?? '').trim();
}

function normalizar(valor) {
  return texto(valor).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function filtrarEventosLocal(eventos = [], filtros = {}) {
  const tipo = texto(filtros.tipoMovimiento ?? filtros.tipo).toLowerCase();
  const accion = texto(filtros.accion).toLowerCase();
  const usuario = normalizar(filtros.usuario ?? filtros.usuarioRut);
  return lista(eventos).filter((evento) => {
    const tipoEvento = texto(evento?.tipoMovimiento ?? evento?.entidad).toLowerCase();
    const accionEvento = texto(evento?.accion).toLowerCase();
    const usuarioEvento = `${texto(evento?.usuarioRut)} ${texto(evento?.usuarioNombre)}`;
    return (!tipo || tipoEvento === tipo)
      && (!accion || accionEvento === accion)
      && (!usuario || normalizar(usuarioEvento).includes(usuario));
  });
}

function fechaVisible(evento) {
  return texto(evento?.fechaHoraVisible) || formatearFechaHoraEvento(evento);
}

function filaEvento(evento) {
  return `<tr data-evento-auditoria data-evento-id="${escapeHtml(evento?.id ?? '')}">
    <td>${escapeHtml(fechaVisible(evento))}</td>
    <td>${escapeHtml(evento?.accion ?? '')}</td>
    <td>${escapeHtml(evento?.tipoMovimiento ?? '')}</td>
    <td>${escapeHtml(evento?.numero ?? '')}</td>
    <td>${escapeHtml(evento?.usuarioNombre ?? '')}</td>
    <td>${escapeHtml(evento?.usuarioRut ?? '')}</td>
    <td>${escapeHtml(evento?.rolNombre ?? '')}</td>
    <td>${escapeHtml(evento?.detalle ?? '')}</td>
  </tr>`;
}

function tablaEventos(eventos) {
  if (eventos.length === 0) {
    return '<p class="estado-vacio" data-estado-vacio-auditoria role="status">No hay eventos registrados para los filtros aplicados.</p>';
  }
  return `<div class="tabla-contenedor"><table class="tabla-datos"><caption>Eventos de auditoría</caption>
    <thead><tr>
      <th scope="col">Fecha y hora</th><th scope="col">Acción</th><th scope="col">Movimiento</th>
      <th scope="col">Número</th><th scope="col">Usuario</th><th scope="col">RUT</th>
      <th scope="col">Rol</th><th scope="col">Detalle</th>
    </tr></thead>
    <tbody>${eventos.map(filaEvento).join('')}</tbody>
  </table></div>`;
}

function filtrosAuditoria(valores = {}) {
  const tipos = [
    { valor: '', etiqueta: 'Todos los movimientos' },
    { valor: 'asiento', etiqueta: 'Asiento' },
    { valor: 'pago', etiqueta: 'Pago o cobro' }
  ];
  const acciones = [
    { valor: '', etiqueta: 'Todas las acciones' },
    { valor: 'crear', etiqueta: 'Crear' },
    { valor: 'editar', etiqueta: 'Editar' },
    { valor: 'anular', etiqueta: 'Anular' }
  ];
  return `<form class="formulario-filtros" data-filtro-auditoria aria-label="Filtros de auditoría">
    <div class="campo-filtro"><label for="filtro-auditoria-tipo">Tipo de movimiento</label><select id="filtro-auditoria-tipo" data-campo="tipoMovimiento">${renderizarOpciones(tipos, valores.tipoMovimiento ?? '')}</select></div>
    <div class="campo-filtro"><label for="filtro-auditoria-accion">Acción</label><select id="filtro-auditoria-accion" data-campo="accion">${renderizarOpciones(acciones, valores.accion ?? '')}</select></div>
    <div class="campo-filtro"><label for="filtro-auditoria-usuario">Usuario</label><input id="filtro-auditoria-usuario" type="search" data-campo="usuario" placeholder="Nombre o RUT" value="${escapeHtml(valores.usuario ?? '')}" /></div>
    <div class="acciones-filtros"><button type="submit" class="btn btn-primario" data-accion="aplicar-filtros-auditoria">Aplicar filtros</button></div>
  </form>`;
}

export function renderizarHistorialMovimiento(eventos = [], tipoMovimiento = '', movimientoId = '') {
  const filtrados = lista(eventos).filter((evento) => (
    (!tipoMovimiento || texto(evento?.tipoMovimiento) === texto(tipoMovimiento))
    && (!movimientoId || texto(evento?.movimientoId) === texto(movimientoId))
  ));
  const filas = filtrados.length > 0
    ? filtrados.map((evento) => `<tr>
        <td>${escapeHtml(fechaVisible(evento))}</td>
        <td>${escapeHtml(evento?.accion ?? '')}</td>
        <td>${escapeHtml(evento?.detalle ?? '')}</td>
        <td>${escapeHtml(evento?.usuarioNombre ?? '')} · ${escapeHtml(evento?.usuarioRut ?? '')}</td>
      </tr>`).join('')
    : `<tr><td colspan="4" role="status">No hay historial para este movimiento.</td></tr>`;
  return `<section class="historial-movimiento" data-historial-movimiento aria-label="Historial del movimiento">
    <table class="tabla-datos"><caption>Historial del movimiento</caption>
      <thead><tr><th scope="col">Fecha y hora</th><th scope="col">Acción</th><th scope="col">Detalle</th><th scope="col">Usuario</th></tr></thead>
      <tbody>${filas}</tbody>
    </table>
  </section>`;
}

export function renderizarAuditoria(contexto = {}) {
  const sesion = contexto.sesion ?? null;
  if (sesion && !puedeConsultarAuditoria(sesion)) {
    return `<section class="vista-auditoria" data-auditoria-consolidada>${renderizarMensaje('error', 'Acceso no disponible')}</section>`;
  }
  const filtros = contexto.valoresFiltros ?? {};
  const eventos = filtrarEventosLocal(contexto.eventos, filtros);
  return `<section class="vista-auditoria" data-auditoria-consolidada aria-labelledby="titulo-auditoria">
    <header class="cabecera-vista"><h1 id="titulo-auditoria">Registro de actividad</h1><p>Consulta de solo lectura de los eventos registrados.</p></header>
    ${filtrosAuditoria(filtros)}
    ${tablaEventos(eventos)}
  </section>`;
}
