import { formatearCLP } from '../contabilidad/dinero.js';
import { escapeHtml, renderizarOpciones } from './utiles.js';

const CAMPOS_POR_TIPO = {
  cuentas: ['texto', 'tipo', 'estado'],
  periodos: ['texto', 'estado'],
  asientos: ['texto', 'estado', 'periodo', 'fechaDesde', 'fechaHasta'],
  pagos: ['texto', 'tipo', 'estado', 'fechaDesde', 'fechaHasta'],
  reportes: ['periodo']
};

const ETIQUETAS_CAMPO = {
  texto: 'Buscar por texto',
  tipo: 'Tipo',
  estado: 'Estado',
  periodo: 'Periodo',
  fechaDesde: 'Fecha desde',
  fechaHasta: 'Fecha hasta'
};

const ESTADOS = ['borrador', 'aprobado', 'anulado', 'cancelado', 'pendiente', 'vencido', 'pagado', 'abierto', 'cerrado', 'activo', 'activa', 'inactivo', 'inactiva'];

function opcionesCampo(campo, tipo, config) {
  const periodoOpciones = config.periodos ?? config.opciones?.periodos ?? [];
  if (campo === 'periodo') {
    return [
      { valor: '', etiqueta: 'Todos los periodos' },
      ...periodoOpciones.map((periodo) => ({
        valor: periodo?.id ?? periodo?.periodoId ?? periodo?.periodo ?? '',
        etiqueta: periodo?.nombre ?? periodo?.periodo ?? periodo?.etiqueta ?? String(periodo ?? '')
      }))
    ];
  }
  if (campo === 'estado') {
    const estados = tipo === 'pagos' ? ['pendiente', 'pagado', 'vencido', 'anulado'] : ESTADOS;
    const etiquetaTodos = tipo === 'pagos' ? 'Todos' : 'Todos los estados';
    return [{ valor: '', etiqueta: etiquetaTodos }, ...estados.map((estado) => ({ valor: estado, etiqueta: estado }))];
  }
  if (campo === 'tipo') {
    const tipos = tipo === 'pagos'
      ? ['pago', 'cobro']
      : ['activo', 'pasivo', 'patrimonio', 'ingreso', 'gasto'];
    return [{ valor: '', etiqueta: 'Todos los tipos' }, ...tipos.map((entrada) => ({ valor: entrada, etiqueta: entrada }))];
  }
  return [];
}

function renderizarCampo(campo, tipo, config, valores) {
  const id = `filtro-${tipo}-${campo}`;
  const etiqueta = ETIQUETAS_CAMPO[campo] ?? campo;
  const valor = valores?.[campo] ?? '';
  const marcaEstadoPagos = tipo === 'pagos' && campo === 'estado' ? ' data-filtro-estado' : '';
  const atributos = `id="${escapeHtml(id)}" data-campo="${escapeHtml(campo)}" aria-label="${escapeHtml(etiqueta)}"${marcaEstadoPagos}`;
  let control;
  if (['tipo', 'estado', 'periodo'].includes(campo)) {
    control = `<select ${atributos}>${renderizarOpciones(opcionesCampo(campo, tipo, config), valor)}</select>`;
  } else if (campo === 'fechaDesde' || campo === 'fechaHasta') {
    control = `<input ${atributos} type="date" value="${escapeHtml(valor)}" />`;
  } else {
    control = `<input ${atributos} type="search" placeholder="Buscar..." value="${escapeHtml(valor)}" />`;
  }
  return `<div class="campo-filtro"><label for="${escapeHtml(id)}">${escapeHtml(etiqueta)}</label>${control}</div>`;
}

export function renderizarFiltros(config = {}, valores = {}) {
  const tipo = String(config.tipo ?? config.seccion ?? 'cuentas');
  const permitidos = CAMPOS_POR_TIPO[tipo] ?? CAMPOS_POR_TIPO.cuentas;
  const solicitados = Array.isArray(config.campos) ? config.campos : permitidos;
  const campos = permitidos.filter((campo) => solicitados.includes(campo));
  return `<form class="formulario-filtros" data-filtros data-tipo-filtro="${escapeHtml(tipo)}" aria-label="Filtros de ${escapeHtml(tipo)}">
    <div class="campos-filtros">${campos.map((campo) => renderizarCampo(campo, tipo, config, valores)).join('')}</div>
    <div class="acciones-filtros">
      <button type="submit" class="btn btn-primario" data-accion="aplicar-filtros">Aplicar filtros</button>
      <button type="reset" class="btn btn-neutro" data-accion="limpiar-filtros">Limpiar</button>
    </div>
  </form>`;
}

export function leerFiltros(formulario) {
  if (!formulario || typeof formulario.querySelectorAll !== 'function') return {};
  const filtros = {};
  formulario.querySelectorAll('[data-campo]').forEach((control) => {
    const campo = control?.dataset?.campo;
    if (!campo) return;
    const valor = control.value ?? '';
    filtros[campo] = (campo === 'fechaDesde' || campo === 'fechaHasta') && !valor ? null : valor;
  });
  return filtros;
}

export function renderizarResultadoFiltrado(resultado = {}, opciones = {}) {
  const registros = Array.isArray(resultado.registros) ? resultado.registros : [];
  const cantidad = Number(resultado.cantidad ?? registros.length);
  const totalCentavos = Number(resultado.totalCentavos ?? 0);
  const mostrarMonto = opciones.mostrarMonto !== false;
  const errores = Object.values(resultado.errores ?? {}).filter((texto) => String(texto ?? '').trim() !== '');
  const mensajeBase = mostrarMonto ? `${cantidad} registro(s) · ${formatearCLP(totalCentavos)}` : `${cantidad} registro(s)`;
  const mensaje = resultado.sinResultados
    ? 'No hay resultados para los filtros aplicados.'
    : mensajeBase;
  const erroresHtml = errores.map((texto) => `<span class="error-filtro" role="alert">${escapeHtml(texto)}</span>`).join('');
  return `<div class="resultado-filtros" data-resultado-filtros role="status"><span>${escapeHtml(mensaje)}</span>${erroresHtml}</div>`;
}
