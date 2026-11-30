import { obtenerAccionesParaFila } from '../../contabilidad/acciones-tabla.js';
import { sumarCentavos } from '../../contabilidad/dinero.js';
import { obtenerColumnasTabla } from '../../contabilidad/interfaz-config.js';
import { puedeEjecutar } from '../../contabilidad/permisos.js';
import { renderFiltrosMovimientos } from '../filtros.js';
import { renderFormularioAsiento } from '../formularios.js';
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

function centavosDe(valor) {
  if (Number.isInteger(valor)) return valor;
  try {
    return Number(String(valor ?? 0)) || 0;
  } catch {
    return 0;
  }
}

function anchoDe(estado, filtros) {
  return texto(filtros.ancho ?? estado.ancho) === 'movil' ? 'movil' : 'escritorio';
}

function cuentasIndice(cuentas) {
  const mapa = new Map();
  lista(cuentas).forEach((cuenta) => {
    const claveCuenta = texto(cuenta?.id ?? cuenta?.code ?? cuenta?.codigo);
    if (claveCuenta) mapa.set(claveCuenta, cuenta);
  });
  return mapa;
}

function nombreCuenta(cuenta) {
  const etiqueta = `${texto(cuenta?.code ?? cuenta?.codigo)} ${texto(cuenta?.name ?? cuenta?.nombre)}`.trim();
  return etiqueta || 'Cuenta sin nombre';
}

function asientosDe(estado) {
  const indiceCuentas = cuentasIndice(estado.cuentas);
  const lineasPorAsiento = new Map();
  lista(estado.lineas).forEach((linea) => {
    const clave = texto(linea?.asiento_id ?? linea?.asientoId ?? linea?.idAsiento);
    if (!clave) return;
    if (!lineasPorAsiento.has(clave)) lineasPorAsiento.set(clave, []);
    lineasPorAsiento.get(clave).push(linea);
  });
  const origen = lista(estado.asientos ?? estado.registros ?? estado.resultados ?? estado.datos);
  return origen.map((asiento) => {
    const id = texto(asiento?.id);
    const lineas = lista(asiento?.lineas ?? lineasPorAsiento.get(id));
    const debito = asiento?.debito !== undefined
      ? centavosDe(asiento.debito)
      : sumarCentavos(lineas.map((linea) => centavosDe(linea?.debit ?? linea?.debito)));
    const credito = asiento?.credito !== undefined
      ? centavosDe(asiento.credito)
      : sumarCentavos(lineas.map((linea) => centavosDe(linea?.credit ?? linea?.credito)));
    const cuentas = lineas.map((linea) => {
      const clave = texto(linea?.cuenta_id ?? linea?.idCuenta ?? linea?.cuenta);
      return nombreCuenta(indiceCuentas.get(clave) || { code: clave });
    });
    return {
      ...asiento,
      id: id || texto(asiento?.numero),
      numero: texto(asiento?.numero ?? asiento?.id),
      fecha: texto(asiento?.date ?? asiento?.fecha),
      concepto: texto(asiento?.concept ?? asiento?.concepto ?? asiento?.glosa),
      cuentas: cuentas.length ? cuentas.join(', ') : (texto(asiento?.cuentas) || 'Sin cuentas'),
      debito,
      credito,
      estado: texto(asiento?.status ?? asiento?.estado),
      lineas
    };
  });
}

export function renderVistaAsientos(estado = {}, filtros = {}) {
  const parametros = objeto(estado);
  const criterios = objeto(filtros);
  const asientos = asientosDe(parametros);
  const sesion = parametros.sesion || null;
  const ancho = anchoDe(parametros, criterios);
  const columnas = obtenerColumnasTabla('asientos', ancho);
  const puedeCrear = !sesion || puedeEjecutar('crear', sesion, 'asientos');
  const formulario = puedeCrear
    ? `<section class="panel-formulario">${renderFormularioAsiento(
      parametros.asientoEditar ?? {},
      parametros.lineasEditar ?? [],
      parametros.cuentas ?? [],
      parametros.periodos ?? []
    )}</section>`
    : '';

  return `<section id="vista-asientos" class="vista vista-asientos" data-vista="asientos">
  <header class="cabecera-vista">
    <h1>Asientos contables</h1>
    <p>Registre movimientos con partida doble y revise su estado.</p>
  </header>
  <div data-filtros-asientos>
    ${renderFiltrosMovimientos(criterios)}
  </div>
  ${formulario}
  ${renderTabla({
    idTabla: 'tabla-asientos',
    titulo: 'Asientos contables',
    tipo: 'asiento',
    columnas,
    filas: asientos,
    sesion,
    ancho,
    vacio: 'No hay asientos contables registrados.',
    accionesPorFila: (fila) => obtenerAccionesParaFila(fila, 'asiento', sesion)
  })}
</section>`;
}
