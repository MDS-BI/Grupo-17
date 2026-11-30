import { claseAccion, obtenerAcciones } from '../contabilidad/acciones-tabla.js';
import { ordenarRegistros } from '../contabilidad/interfaz-config.js';
import { escapeHtml, formatearFecha, formatearMonto, insigniaEstado } from './utiles.js';

const ACCIONES_DATO = {
  'Ver detalle': 'ver-detalle',
  Editar: 'editar',
  Aprobar: 'aprobar',
  Eliminar: 'eliminar',
  Anular: 'anular',
  Historial: 'historial',
  'Marcar pagado': 'marcar-pagado',
  Cerrar: 'cerrar-periodo'
};

function normalizarColumnas(columnas) {
  return (Array.isArray(columnas) ? columnas : []).map((columna) => (
    typeof columna === 'string' ? { clave: columna, etiqueta: columna } : { ...columna }
  ));
}

function tipoColumna(columna) {
  if (columna.tipo) return columna.tipo;
  const clave = String(columna.clave ?? '').toLowerCase();
  if (clave.includes('fecha') || clave.includes('vencimiento')) return 'fecha';
  if (/monto|importe|debe|haber|saldo|centavos|valor|total/.test(clave)) return 'centavos';
  if (clave.includes('estado')) return 'estado';
  return 'texto';
}

export function renderizarCelda(valor, tipo) {
  if (tipo === 'html') return String(valor ?? '');
  if (valor === null || valor === undefined || valor === '') return '—';
  if (tipo === 'centavos') return escapeHtml(formatearMonto(valor));
  if (tipo === 'fecha') return escapeHtml(formatearFecha(valor));
  if (tipo === 'estado') return insigniaEstado(valor);
  return escapeHtml(valor);
}

export function renderizarAccionesTabla(tipo, estado, permisos = null) {
  const acciones = obtenerAcciones(tipo, estado, permisos);
  if (acciones.length === 0) return '<span class="sin-acciones">—</span>';
  const botones = acciones.map((etiqueta) => {
    const modificador = claseAccion(etiqueta);
    const dato = ACCIONES_DATO[etiqueta] ?? 'ver-detalle';
    return `<button type="button" class="btn-accion btn-accion-${escapeHtml(modificador)}" data-accion-tabla data-accion="${escapeHtml(dato)}" aria-label="${escapeHtml(etiqueta)}">${escapeHtml(etiqueta)}</button>`;
  }).join('');
  return `<div class="acciones-tabla" data-acciones-tabla role="group" aria-label="Acciones de la fila">${botones}</div>`;
}

export function renderizarEstadoVista(estado = 'listo', mensaje = '') {
  const texto = String(mensaje ?? '').trim();
  let contenido = '';
  let oculto = '';
  let tipoDato = estado;
  if (estado === 'cargando') {
    contenido = 'Cargando…';
  } else if (estado === 'vacio') {
    contenido = texto || 'No hay registros para mostrar.';
  } else if (estado === 'error') {
    contenido = texto || 'No se pudo cargar la información.';
  } else {
    tipoDato = 'listo';
    oculto = 'hidden';
  }
  return `<div class="estado-vista estado-vista-${escapeHtml(tipoDato)}" data-estado-vista data-estado="${escapeHtml(tipoDato)}" role="status" ${oculto}>${escapeHtml(contenido)}</div>`;
}

export function renderizarTabla({
  columnas = [],
  registros = [],
  tipo = '',
  permisos = null,
  acciones = true,
  estado = 'listo',
  mensaje = '',
  orden = null,
  sentido = 'asc',
  ancho = 'escritorio'
} = {}) {
  const original = Array.isArray(registros) ? registros : [];
  const esMovil = ancho !== 'escritorio';
  const definiciones = normalizarColumnas(columnas)
    .filter((columna) => !(esMovil && columna.ocultarEnMovil));
  const conAcciones = definiciones.some((columna) => columna.clave === 'acciones');
  if (acciones && !conAcciones) definiciones.push({ clave: 'acciones', etiqueta: 'Acciones', tipo: 'html' });
  const filasOrdenadas = orden ? ordenarRegistros(original, orden, sentido) : [...original];
  const cabeceras = definiciones.map((columna) => {
    const direccion = orden === columna.clave
      ? (sentido === 'desc' ? 'descending' : 'ascending')
      : 'none';
    const indicador = direccion === 'ascending' ? ' ↑' : direccion === 'descending' ? ' ↓' : ' ↕';
    return `<th scope="col" data-ordenar="${escapeHtml(columna.clave)}" aria-sort="${direccion}">${escapeHtml(columna.etiqueta)}<span aria-hidden="true">${indicador}</span></th>`;
  }).join('');
  const cuerpo = filasOrdenadas.map((registro) => {
    const estadoFila = String(registro?.estado ?? registro?.status ?? '');
    const celdas = definiciones.map((columna) => {
      if (columna.clave === 'acciones') {
        return `<td>${acciones ? renderizarAccionesTabla(tipo, estadoFila, permisos) : renderizarCelda(registro?.[columna.clave], 'html')}</td>`;
      }
      const tipoCelda = tipoColumna(columna);
      let contenido = renderizarCelda(registro?.[columna.clave], tipoCelda);
      if (columna.clave === 'estado' && String(tipo) === 'periodo') {
        contenido = `<span data-estado-periodo="${escapeHtml(estadoFila)}">${contenido}</span>`;
      }
      return `<td>${contenido}</td>`;
    }).join('');
    const idFila = registro?.id ?? registro?.numero ?? '';
    const atributoId = idFila === '' ? '' : ` data-id="${escapeHtml(idFila)}"`;
    const atributoPago = String(tipo) === 'pago'
      ? ` data-pago-id="${escapeHtml(idFila)}" data-estado-pago="${escapeHtml(estadoFila)}"`
      : '';
    return `<tr data-fila-tabla data-tipo="${escapeHtml(tipo)}" data-estado="${escapeHtml(estadoFila)}"${atributoId}${atributoPago}>${celdas}</tr>`;
  }).join('');
  return `<div class="tabla-contenedor" data-tabla="${escapeHtml(tipo)}">
    ${renderizarEstadoVista(estado, mensaje)}
    <table class="tabla-datos tabla-ordenable">
      <caption>Listado de ${escapeHtml(tipo || 'registros')}</caption>
      <thead><tr>${cabeceras}</tr></thead>
      <tbody>${cuerpo}</tbody>
    </table>
  </div>`;
}
