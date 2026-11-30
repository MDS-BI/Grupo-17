import { CLAVES, cargarColeccion, guardarColeccion } from './almacenamiento.js';
import { formatearCLP } from './dinero.js';
import { compararFechas, fechaHoyISO } from './fechas.js';
import { obtenerSesionParaEvento } from './sesion.js';

const ETIQUETAS_CAMPOS = {
  concept: 'Glosa',
  concepto: 'Glosa',
  date: 'Fecha',
  fecha: 'Fecha',
  fechaVencimiento: 'Fecha de vencimiento',
  amount: 'Importe',
  monto: 'Importe',
  totalDebit: 'Total débito',
  totalCredit: 'Total crédito',
  status: 'Estado',
  estado: 'Estado',
  notes: 'Notas',
  notas: 'Notas',
  method: 'Medio de pago',
  metodo: 'Medio de pago',
  name: 'Nombre',
  nombre: 'Nombre',
  description: 'Descripción',
  descripcion: 'Descripción'
};

const CAMPOS_IMPORTE = ['amount', 'monto', 'totalDebit', 'totalCredit', 'debit', 'credit', 'debito', 'credito'];

function texto(valor) {
  return String(valor ?? '').trim();
}

function copiar(registro) {
  return { ...registro };
}

function siguienteIdentificador(eventos) {
  let contador = eventos.length + 1;
  let candidato = `aud-${contador}`;
  while (eventos.some((evento) => evento?.id === candidato)) {
    contador += 1;
    candidato = `aud-${contador}`;
  }
  return candidato;
}

function normalizarCambios(lista = []) {
  return (lista || []).filter((cambio) => cambio && texto(cambio.campo)).map((cambio) => ({
    campo: texto(cambio.campo),
    valorAnterior: cambio.valorAnterior ?? null,
    valorNuevo: cambio.valorNuevo ?? null
  }));
}

function formatearValor(campo, valor) {
  const esImporte = CAMPOS_IMPORTE.includes(campo) && Number.isInteger(Number(valor));
  return esImporte ? formatearCLP(valor) : (texto(valor) || 'sin valor');
}

export function registrarAuditoria(evento = {}) {
  const eventos = cargarColeccion(CLAVES.auditoria, []);
  const sesion = obtenerSesionParaEvento();
  const registro = {
    ...evento,
    id: texto(evento.id) || siguienteIdentificador(eventos),
    fechaHora: texto(evento.fechaHora) || `${fechaHoyISO()}T00:00:00.000Z`,
    accion: texto(evento.accion) || 'crear',
    tipoMovimiento: texto(evento.tipoMovimiento),
    movimientoId: texto(evento.movimientoId),
    numero: texto(evento.numero),
    usuarioRut: sesion?.usuarioRut ?? texto(evento.usuarioRut),
    usuarioNombre: sesion?.usuarioNombre ?? texto(evento.usuarioNombre),
    rolId: sesion?.rolId ?? texto(evento.rolId),
    rolNombre: sesion?.rolNombre ?? texto(evento.rolNombre),
    camposModificados: normalizarCambios(evento.camposModificados)
  };
  guardarColeccion(CLAVES.auditoria, [...eventos, registro]);
  return copiar(registro);
}

export function obtenerAuditoria() {
  return cargarColeccion(CLAVES.auditoria, [])
    .map(copiar)
    .sort((primera, segunda) => compararFechas(segunda.fechaHora, primera.fechaHora));
}

export function filtrarAuditoria(filtros = {}) {
  const criterios = filtros || {};
  const tipoMovimiento = texto(criterios.tipoMovimiento);
  const accion = texto(criterios.accion);
  const usuarioRut = texto(criterios.usuarioRut);
  const movimientoId = texto(criterios.movimientoId);
  const numero = texto(criterios.numero);
  const textoBusqueda = texto(criterios.texto).toLowerCase();

  return obtenerAuditoria().filter((evento) => {
    if (tipoMovimiento && texto(evento.tipoMovimiento) !== tipoMovimiento) return false;
    if (accion && texto(evento.accion) !== accion) return false;
    if (usuarioRut && texto(evento.usuarioRut) !== usuarioRut) return false;
    if (movimientoId && texto(evento.movimientoId) !== movimientoId) return false;
    if (numero && texto(evento.numero) !== numero) return false;
    if (textoBusqueda) {
      const contenido = [evento.numero, evento.usuarioNombre, evento.rolNombre, evento.accion]
        .join(' ')
        .toLowerCase();
      if (!contenido.includes(textoBusqueda)) return false;
    }
    return true;
  });
}

export function formatearCambios(evento = {}) {
  return normalizarCambios(evento.camposModificados).map((cambio) => {
    const etiqueta = ETIQUETAS_CAMPOS[cambio.campo] || cambio.campo;
    return `${etiqueta}: ${formatearValor(cambio.campo, cambio.valorAnterior)} → ${formatearValor(cambio.campo, cambio.valorNuevo)}`;
  });
}

export function registrarCambios(tipoMovimiento, movimiento, campos = [], valoresAnteriores = {}) {
  const cambios = (campos || []).filter((campo) => {
    const nombre = texto(campo);
    const anterior = valoresAnteriores?.[nombre];
    const nuevo = movimiento?.[nombre];
    return nombre && anterior !== nuevo;
  }).map((campo) => ({
    campo,
    valorAnterior: valoresAnteriores?.[campo] ?? null,
    valorNuevo: movimiento?.[campo] ?? null
  }));
  if (!cambios.length) return null;
  return registrarAuditoria({
    accion: 'editar',
    tipoMovimiento,
    movimientoId: texto(movimiento?.id),
    numero: texto(movimiento?.numero),
    camposModificados: cambios
  });
}
