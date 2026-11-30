import { obtenerAccionesParaFila } from '../../contabilidad/acciones-tabla.js';
import { obtenerColumnasTabla } from '../../contabilidad/interfaz-config.js';
import { puedeEjecutar } from '../../contabilidad/permisos.js';
import { renderFiltrosMovimientos } from '../filtros.js';
import { renderFormularioPeriodo } from '../formularios.js';
import { renderTabla } from '../tabla.js';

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

function periodosDe(estado) {
  const origen = lista(estado.periodos ?? estado.registros ?? estado.resultados ?? estado.datos);
  return origen.map((periodo) => ({
    ...periodo,
    id: texto(periodo?.id),
    nombre: texto(periodo?.name ?? periodo?.nombre),
    inicio: texto(periodo?.startDate ?? periodo?.fechaInicio),
    fin: texto(periodo?.endDate ?? periodo?.fechaFin),
    estado: texto(periodo?.status ?? periodo?.estado),
    esActual: periodo?.esActual === true || periodo?.actual === true
  }));
}

export function renderVistaPeriodos(estado = {}, filtros = {}) {
  const parametros = objeto(estado);
  const criterios = objeto(filtros);
  const periodos = periodosDe(parametros);
  const sesion = parametros.sesion || null;
  const ancho = anchoDe(parametros, criterios);
  const columnas = obtenerColumnasTabla('periodos', ancho);
  const puedeCrear = !sesion || puedeEjecutar('crear', sesion, 'periodos');
  const formulario = puedeCrear
    ? `<section class="panel-formulario">${renderFormularioPeriodo(parametros.periodoEditar ?? {})}</section>`
    : '';

  return `<section id="vista-periodos" class="vista vista-periodos" data-vista="periodos">
  <header class="cabecera-vista">
    <h1>Periodos contables</h1>
    <p>Defina rangos de trabajo, consulte su estado y cierre los periodos autorizados.</p>
  </header>
  <div id="periodos-filtro">
    ${renderFiltrosMovimientos(criterios)}
  </div>
  ${formulario}
  ${renderTabla({
    idTabla: 'tabla-periodos',
    titulo: 'Periodos contables',
    tipo: 'periodo',
    columnas,
    filas: periodos,
    sesion,
    ancho,
    vacio: 'No hay periodos contables registrados.',
    accionesPorFila: (fila) => obtenerAccionesParaFila(fila, 'periodo', sesion)
  })}
</section>`;
}
