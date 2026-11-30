import { aCentavos, centavosAUnidades } from '../contabilidad/dinero.js';
import { totalesAsiento } from '../contabilidad/asientos.js';
import { escapeHtml, formatearMonto, renderizarOpciones } from './utiles.js';

function valorImporte(valor) {
  if (typeof valor === 'number' && Number.isInteger(valor)) return String(centavosAUnidades(valor));
  return String(valor ?? '');
}

function centavosDe(valor) {
  if (typeof valor === 'number' && Number.isInteger(valor)) return valor;
  try {
    return aCentavos(valor);
  } catch {
    return 0;
  }
}

function errorCampo(errores, nombre) {
  const mensaje = String(errores?.[nombre] ?? '').trim();
  return mensaje ? `<p class="error-campo" data-error-campo="${escapeHtml(nombre)}" role="alert">${escapeHtml(mensaje)}</p>` : '';
}

function campo({
  nombre,
  etiqueta,
  tipo = 'text',
  valor = '',
  opciones = null,
  errores = {},
  modo = '',
  extra = ''
} = {}) {
  const id = `campo-${String(nombre).replace(/[^a-zA-Z0-9]/g, '-')}`;
  const atributos = `id="${escapeHtml(id)}" data-campo="${escapeHtml(nombre)}" aria-label="${escapeHtml(etiqueta)}" ${extra}`;
  let control;
  if (opciones) {
    control = `<select ${atributos}>${renderizarOpciones(opciones, valor)}</select>`;
  } else if (tipo === 'textarea') {
    control = `<textarea ${atributos} rows="3">${escapeHtml(valor)}</textarea>`;
  } else {
    control = `<input ${atributos} type="${escapeHtml(tipo)}" value="${escapeHtml(valor)}"${modo ? ` inputmode="${escapeHtml(modo)}"` : ''} />`;
  }
  return `<div class="campo-formulario">${tipo === 'checkbox' ? '' : `<label for="${escapeHtml(id)}">${escapeHtml(etiqueta)}</label>`}${control}${errorCampo(errores, nombre)}</div>`;
}

function botones(accionGuardar) {
  return `<div class="acciones-formulario">
    <button type="submit" class="btn btn-primario" data-accion="${escapeHtml(accionGuardar)}">Guardar</button>
    <button type="button" class="btn btn-neutro" data-accion="cancelar-formulario">Cancelar</button>
  </div>`;
}

function lineasVacias() {
  return [
    { cuentaId: '', debe: '', haber: '', descripcion: '' },
    { cuentaId: '', debe: '', haber: '', descripcion: '' }
  ];
}

function renderizarLinea(linea, cuentas, indice, errores) {
  const opcionesCuentas = [
    { valor: '', etiqueta: 'Seleccione una cuenta' },
    ...cuentas.map((cuenta) => ({
      valor: cuenta?.id ?? cuenta?.codigo ?? '',
      etiqueta: `${cuenta?.codigo ?? ''} - ${cuenta?.nombre ?? ''}`.replace(/^- /, '')
    }))
  ];
  const seleccion = String(linea?.cuentaId ?? '');
  return `<tr data-linea="${indice}" data-linea-id="${escapeHtml(linea?.id ?? '')}">
    <td><select data-campo="cuentaId" aria-label="Cuenta de la línea ${indice + 1}">${renderizarOpciones(opcionesCuentas, seleccion)}</select></td>
    <td><input data-campo="debe" type="text" inputmode="decimal" aria-label="Debe de la línea ${indice + 1}" value="${escapeHtml(valorImporte(linea?.debe ?? ''))}" /></td>
    <td><input data-campo="haber" type="text" inputmode="decimal" aria-label="Haber de la línea ${indice + 1}" value="${escapeHtml(valorImporte(linea?.haber ?? ''))}" /></td>
    <td><input data-campo="descripcion" type="text" aria-label="Descripción de la línea ${indice + 1}" value="${escapeHtml(linea?.descripcion ?? '')}" /></td>
    <td><button type="button" class="btn-accion btn-accion-peligro" data-accion="eliminar-linea" data-indice="${indice}" aria-label="Eliminar línea ${indice + 1}">Eliminar línea</button></td>
  </tr>${errorCampo(errores, `linea${indice + 1}`)}`;
}

export function renderizarFormularioCuenta({ cuenta = {}, cuentas = [], errores = {} } = {}) {
  const tipos = ['activo', 'pasivo', 'patrimonio', 'ingreso', 'gasto'];
  const estados = [
    { valor: 'activo', etiqueta: 'Activo' },
    { valor: 'inactivo', etiqueta: 'Inactivo' }
  ];
  const padres = [
    { valor: '', etiqueta: 'Sin cuenta superior' },
    ...cuentas
      .filter((item) => (item?.id ?? item?.codigo) !== (cuenta?.id ?? cuenta?.codigo))
      .map((item) => ({
        valor: item?.id ?? item?.codigo ?? '',
        etiqueta: `${item?.codigo ?? ''} - ${item?.nombre ?? ''}`.replace(/^- /, '')
      }))
  ];
  const id = cuenta?.id ?? cuenta?.cuentaId ?? '';
  return `<form class="formulario-datos" data-formulario="cuenta" aria-label="Formulario de cuenta contable">
    ${campo({ nombre: 'codigo', etiqueta: 'Código', valor: cuenta?.codigo ?? cuenta?.numero ?? '', errores })}
    ${campo({ nombre: 'nombre', etiqueta: 'Nombre', valor: cuenta?.nombre ?? '', errores })}
    ${campo({ nombre: 'tipo', etiqueta: 'Tipo', valor: cuenta?.tipo ?? '', opciones: [{ valor: '', etiqueta: 'Seleccione un tipo' }, ...tipos.map((tipo) => ({ valor: tipo, etiqueta: tipo }))], errores })}
    ${campo({ nombre: 'padreId', etiqueta: 'Cuenta superior', valor: cuenta?.padreId ?? cuenta?.parent_id ?? '', opciones: padres, errores })}
    ${campo({ nombre: 'descripcion', etiqueta: 'Descripción', valor: cuenta?.descripcion ?? '', tipo: 'textarea', errores })}
    ${campo({ nombre: 'estado', etiqueta: 'Estado', valor: cuenta?.estado ?? 'activo', opciones: estados, errores })}
    ${id ? `<input type="hidden" data-campo="id" value="${escapeHtml(id)}" />` : ''}
    ${botones('guardar-cuenta')}
  </form>`;
}

export function renderizarFormularioAsiento({ asiento = {}, lineas = [], cuentas = [], errores = {} } = {}) {
  const filas = Array.isArray(lineas) && lineas.length > 0 ? lineas : lineasVacias();
  const periodos = asiento.periodos ?? [];
  const opcionesPeriodos = [
    { valor: '', etiqueta: 'Seleccione un periodo abierto' },
    ...periodos.map((periodo) => ({
      valor: periodo?.id ?? periodo?.periodo ?? '',
      etiqueta: periodo?.nombre ?? periodo?.periodo ?? String(periodo ?? '')
    }))
  ];
  const totales = totalesAsiento(filas.map((linea) => ({
    debe: centavosDe(linea?.debe ?? 0),
    haber: centavosDe(linea?.haber ?? 0)
  })));
  const id = asiento?.id ?? '';
  const numero = asiento?.numero ?? 'Automático';
  return `<form class="formulario-datos" data-formulario="asiento" aria-label="Formulario de asiento contable">
    <div class="fila-formulario">
      ${campo({ nombre: 'fecha', etiqueta: 'Fecha', tipo: 'date', valor: asiento?.fecha ?? '', errores })}
      ${campo({ nombre: 'periodoId', etiqueta: 'Periodo contable', valor: asiento?.periodoId ?? '', opciones: opcionesPeriodos, errores })}
    </div>
    ${campo({ nombre: 'descripcion', etiqueta: 'Descripción', valor: asiento?.descripcion ?? '', tipo: 'textarea', errores })}
    <p class="dato-automatico">Número y folio automáticos: ${escapeHtml(numero)}</p>
    <div class="lineas-asiento" data-lineas>
      <table class="tabla-lineas"><caption>Líneas contables</caption>
        <thead><tr><th scope="col">Cuenta</th><th scope="col">Debe (CLP)</th><th scope="col">Haber (CLP)</th><th scope="col">Descripción</th><th scope="col">Acciones</th></tr></thead>
        <tbody>${filas.map((linea, indice) => renderizarLinea(linea, cuentas, indice, errores)).join('')}</tbody>
      </table>
      <button type="button" class="btn btn-neutro" data-accion="agregar-linea">Agregar línea</button>
    </div>
    <div class="totales-asiento" role="status">
      <span>Total debe: <strong>${escapeHtml(formatearMonto(totales.totalDebe))}</strong></span>
      <span>Total haber: <strong>${escapeHtml(formatearMonto(totales.totalHaber))}</strong></span>
    </div>
    ${errorCampo(errores, 'totales')}
    ${id ? `<input type="hidden" data-campo="id" value="${escapeHtml(id)}" />` : ''}
    ${botones('guardar-asiento')}
  </form>`;
}

export function renderizarFormularioPago({ pago = {}, entidades = [], errores = {} } = {}) {
  const opcionesEntidades = [
    { valor: '', etiqueta: 'Sin entidad asociada' },
    ...entidades.map((entidad) => ({
      valor: entidad?.id ?? entidad?.entity_id ?? '',
      etiqueta: entidad?.nombre ?? entidad?.name ?? String(entidad ?? '')
    }))
  ];
  const opcionesTipo = [
    { valor: 'pago', etiqueta: 'Pago' },
    { valor: 'cobro', etiqueta: 'Cobro' }
  ];
  const id = pago?.id ?? '';
  return `<form class="formulario-datos" data-formulario="pago" aria-label="Formulario de pago o cobro">
    <div class="fila-formulario">
      ${campo({ nombre: 'fecha', etiqueta: 'Fecha', tipo: 'date', valor: pago?.fecha ?? '', errores })}
      ${campo({ nombre: 'tipo', etiqueta: 'Tipo', valor: pago?.tipo ?? 'pago', opciones: opcionesTipo, errores })}
    </div>
    <div class="fila-formulario">
      ${campo({ nombre: 'monto', etiqueta: 'Monto', valor: valorImporte(pago?.monto ?? ''), modo: 'decimal', errores })}
      ${campo({ nombre: 'vencimiento', etiqueta: 'Vencimiento', tipo: 'date', valor: pago?.vencimiento ?? '', errores })}
    </div>
    ${campo({ nombre: 'entidadId', etiqueta: 'Entidad', valor: pago?.entidadId ?? '', opciones: opcionesEntidades, errores })}
    ${campo({ nombre: 'concepto', etiqueta: 'Concepto', valor: pago?.concepto ?? '', tipo: 'textarea', errores })}
    ${id ? `<input type="hidden" data-campo="id" value="${escapeHtml(id)}" />` : ''}
    ${botones('guardar-pago')}
  </form>`;
}

export function renderizarFormularioPeriodo({ periodo = {}, errores = {} } = {}) {
  const id = periodo?.id ?? '';
  return `<form class="formulario-datos" data-formulario="periodo" aria-label="Formulario de periodo contable">
    ${campo({ nombre: 'nombre', etiqueta: 'Nombre', valor: periodo?.nombre ?? '', errores })}
    <div class="fila-formulario">
      ${campo({ nombre: 'fechaInicio', etiqueta: 'Fecha de inicio', tipo: 'date', valor: periodo?.startDate ?? periodo?.fechaInicio ?? '', errores })}
      ${campo({ nombre: 'fechaFin', etiqueta: 'Fecha de término', tipo: 'date', valor: periodo?.endDate ?? periodo?.fechaFin ?? '', errores })}
    </div>
    ${id ? `<input type="hidden" data-campo="id" value="${escapeHtml(id)}" />` : ''}
    ${botones('guardar-periodo')}
  </form>`;
}

export function renderizarConfirmacion(mensaje, datos = {}) {
  const detalles = Object.entries(datos ?? {}).filter(([, valor]) => valor !== null && valor !== undefined && valor !== '');
  const lista = detalles.length > 0
    ? `<dl class="detalles-confirmacion">${detalles.map(([clave, valor]) => `<div><dt>${escapeHtml(clave)}</dt><dd>${escapeHtml(valor)}</dd></div>`).join('')}</dl>`
    : '';
  return `<section class="confirmacion" data-confirmar-eliminacion role="alertdialog" aria-labelledby="titulo-confirmacion">
    <h2 id="titulo-confirmacion">Confirmar acción</h2>
    <p>${escapeHtml(mensaje)}</p>
    ${lista}
    <div class="acciones-confirmacion">
      <button type="button" class="btn btn-neutro" data-accion="cancelar-eliminacion">Cancelar</button>
      <button type="button" class="btn btn-peligro" data-accion="confirmar-eliminacion">Confirmar</button>
    </div>
  </section>`;
}

export function leerFormulario(formulario) {
  if (!formulario || typeof formulario.querySelectorAll !== 'function') return {};
  const datos = {};
  formulario.querySelectorAll('[data-campo]').forEach((control) => {
    if (typeof control.closest === 'function' && control.closest('[data-linea]')) return;
    const campo = control?.dataset?.campo;
    if (campo) datos[campo] = control.value ?? '';
  });
  const lineas = [];
  formulario.querySelectorAll('[data-linea]').forEach((fila) => {
    const linea = {};
    fila.querySelectorAll('[data-campo]').forEach((control) => {
      const campo = control?.dataset?.campo;
      if (campo) linea[campo] = control.value ?? '';
    });
    lineas.push(linea);
  });
  if (lineas.length > 0) datos.lineas = lineas;
  return datos;
}
