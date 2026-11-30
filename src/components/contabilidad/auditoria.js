import { formatearCambios } from '../../contabilidad/auditoria.js';
import { obtenerColumnasTabla } from '../../contabilidad/interfaz-config.js';
import { puedeEjecutar } from '../../contabilidad/permisos.js';
import { renderFiltrosMovimientos } from '../filtros.js';
import { renderTabla } from '../tabla.js';
import { escapeHtml } from '../utiles.js';

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

function objeto(valor) {
  return valor && typeof valor === 'object' ? valor : {};
}

function texto(valor) {
  return String(valor ?? '').trim();
}

function anchoDe(estado, filtros) {
  return texto(filtros.ancho ?? estado.ancho) === 'movil' ? 'movil' : 'escritorio';
}

function eventosDe(estado) {
  const origen = lista(estado.auditoria ?? estado.eventos ?? estado.registros ?? estado.resultados);
  return origen.map((evento) => ({
    ...evento,
    id: texto(evento?.id),
    fecha: texto(evento?.fechaHora ?? evento?.fecha),
    accion: texto(evento?.accion),
    movimiento: texto(evento?.numero ?? evento?.movimientoId),
    usuario: texto(evento?.usuarioNombre ?? evento?.usuarioRut),
    rol: texto(evento?.rolNombre ?? evento?.rolId),
    cambios: formatearCambios(evento).join('; ') || 'Sin cambios registrados',
    tipoMovimiento: texto(evento?.tipoMovimiento)
  }));
}

function renderHistorial(movimiento, eventos, ancho) {
  if (!movimiento) return '';
  const identificador = texto(movimiento?.id ?? movimiento?.numero);
  const propios = eventos.filter((evento) => (
    texto(evento?.movimientoId) === identificador || texto(evento?.numero) === texto(movimiento?.numero)
  ));
  return `<section class="historial-movimiento" data-historial-movimiento>
  <h2>Historial del movimiento</h2>
  <p>Referencia: ${escapeHtml(texto(movimiento?.numero) || identificador || 'sin número')}</p>
  ${renderTabla({
    idTabla: 'tabla-historial-movimiento',
    titulo: 'Eventos del movimiento',
    tipo: 'auditoria',
    columnas: obtenerColumnasTabla('auditoria', ancho),
    filas: propios,
    ancho,
    vacio: 'Este movimiento no tiene eventos registrados.'
  })}
</section>`;
}

export function renderVistaAuditoria(estado = {}, filtros = {}) {
  const parametros = objeto(estado);
  const criterios = objeto(filtros);
  const sesion = parametros.sesion || null;
  const ancho = anchoDe(parametros, criterios);
  const eventos = eventosDe(parametros);

  if (sesion && !puedeEjecutar('verAuditoria', sesion, 'reportes')) {
    return `<section id="vista-auditoria" class="vista vista-auditoria" data-vista="auditoria">
  <header class="cabecera-vista"><h1>Historial de auditoría</h1></header>
  <p class="mensaje-acceso" data-mensaje="acceso" role="alert">Acceso no disponible</p>
</section>`;
  }

  return `<section id="vista-auditoria" class="vista vista-auditoria" data-vista="auditoria">
  <header class="cabecera-vista">
    <h1>Historial de auditoría</h1>
    <p>Consulte los eventos de creación, edición y anulación registrados.</p>
  </header>
  <div data-filtro-auditoria>
    ${renderFiltrosMovimientos(criterios)}
  </div>
  <p class="estado-vacio" data-estado-vacio-auditoria${eventos.length ? ' hidden' : ''} role="status">No hay eventos de auditoría registrados.</p>
  <div data-auditoria-consolidada>
    ${renderTabla({
      idTabla: 'tabla-auditoria',
      titulo: 'Eventos registrados',
      tipo: 'auditoria',
      columnas: obtenerColumnasTabla('auditoria', ancho),
      filas: eventos,
      ancho,
      vacio: 'No hay eventos de auditoría registrados.'
    })}
  </div>
  ${renderHistorial(parametros.movimiento, eventos, ancho)}
</section>`;
}
