import { obtenerAccionesParaFila } from '../../contabilidad/acciones-tabla.js';
import { obtenerColumnasTabla } from '../../contabilidad/interfaz-config.js';
import { puedeEjecutar } from '../../contabilidad/permisos.js';
import { renderFiltrosMovimientos } from '../filtros.js';
import { renderFormularioCuenta } from '../formularios.js';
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

function cuentasDe(estado) {
  const origen = lista(estado.cuentas ?? estado.registros ?? estado.resultados ?? estado.datos);
  const saldos = new Map();
  lista(estado.saldos).forEach((saldo) => {
    const clave = texto(saldo?.cuentaId ?? saldo?.id ?? saldo?.codigo ?? saldo?.code);
    if (clave) saldos.set(clave, saldo?.saldo ?? 0);
  });
  return origen.map((cuenta) => {
    const id = texto(cuenta?.id ?? cuenta?.cuentaId);
    const claveCatalogo = id || texto(cuenta?.code ?? cuenta?.codigo);
    return {
      ...cuenta,
      id: claveCatalogo,
      codigo: texto(cuenta?.code ?? cuenta?.codigo),
      nombre: texto(cuenta?.name ?? cuenta?.nombre),
      tipo: texto(cuenta?.type ?? cuenta?.tipo),
      saldo: saldos.get(claveCatalogo) ?? cuenta?.saldo ?? 0,
      estado: texto(cuenta?.status ?? cuenta?.estado),
      tieneMovimiento: cuenta?.tieneMovimiento === true
    };
  });
}

export function renderVistaCuentas(estado = {}, filtros = {}) {
  const parametros = objeto(estado);
  const criterios = objeto(filtros);
  const cuentas = cuentasDe(parametros);
  const sesion = parametros.sesion || null;
  const ancho = anchoDe(parametros, criterios);
  const columnas = obtenerColumnasTabla('cuentas', ancho);
  const puedeCrear = !sesion || puedeEjecutar('crear', sesion, 'cuentas');
  const formulario = puedeCrear
    ? `<section class="panel-formulario">${renderFormularioCuenta(parametros.cuentaEditar ?? {}, cuentas)}</section>`
    : '';

  return `<section id="vista-cuentas" class="vista vista-cuentas" data-vista="cuentas">
  <header class="cabecera-vista">
    <h1>Cuentas contables</h1>
    <p>Administre el plan de cuentas, su jerarquía y su estado.</p>
  </header>
  ${renderFiltrosMovimientos(criterios)}
  ${formulario}
  ${renderTabla({
    idTabla: 'tabla-cuentas',
    titulo: 'Plan de cuentas',
    tipo: 'cuenta',
    columnas,
    filas: cuentas,
    sesion,
    ancho,
    vacio: 'No hay cuentas contables registradas.',
    accionesPorFila: (fila) => obtenerAccionesParaFila(fila, 'cuenta', sesion, {
      tieneMovimiento: fila.tieneMovimiento === true
    })
  })}
</section>`;
}
