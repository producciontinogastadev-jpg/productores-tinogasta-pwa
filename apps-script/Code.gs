const NOMBRE_HOJA = 'REGISTRO';
const FILA_INICIO_DATOS = 6;
const COLUMNAS_REGISTRO = 50;

function doGet() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(NOMBRE_HOJA);
  const info = {
    status: 'online',
    servicio: 'Webhook PWA Productores Tinogasta',
    hoja: NOMBRE_HOJA,
    totalFilas: sheet ? sheet.getLastRow() : 0,
    timestamp: new Date().toISOString(),
  };

  return ContentService.createTextOutput(JSON.stringify(info))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  let lockAdquirido = false;

  try {
    lockAdquirido = lock.tryLock(30000);
    if (!lockAdquirido) {
      return respuestaJson(false, 'Hay otra operación en curso; no se modificó la hoja.');
    }

    if (!e || !e.postData || !e.postData.contents) {
      return respuestaJson(false, 'No se recibieron datos en la petición.');
    }

    const payload = JSON.parse(e.postData.contents);
    if (!payload || typeof payload !== 'object') {
      return respuestaJson(false, 'El contenido de la petición no es un registro válido.');
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(NOMBRE_HOJA);
    if (!sheet) {
      return respuestaJson(false, 'No se encontró la hoja "' + NOMBRE_HOJA + '".');
    }

    const tipoTramite = payload.tipoTramite || 'ALTA';
    const tiposPermitidos = ['ALTA', 'ACTUALIZACION', 'BAJA', 'RESTAURACION'];
    if (tiposPermitidos.indexOf(tipoTramite) === -1) {
      return respuestaJson(false, 'El tipo de trámite no está permitido.');
    }

    const requiereFilaExistente =
      tipoTramite !== 'ALTA' || Boolean(payload.productorExistenteId);
    let filaDestino;
    let esActualizacion = requiereFilaExistente;

    if (requiereFilaExistente) {
      const resultadoBusqueda = buscarFilaProductor(
        sheet,
        payload.dni,
        payload.nroRegistro
      );
      if (!resultadoBusqueda.fila) {
        return respuestaJson(false, resultadoBusqueda.error);
      }
      filaDestino = resultadoBusqueda.fila;
    } else {
      filaDestino = obtenerSiguienteFilaLibre(sheet);
    }

    aplicarDatosEnFila(sheet, filaDestino, payload, esActualizacion);

    return respuestaJson(true, 'Registro guardado con éxito en Sheets.', {
      fila: filaDestino,
      tipoTramite: tipoTramite === 'ALTA' && esActualizacion
        ? 'ACTUALIZACION'
        : tipoTramite,
    });
  } catch (error) {
    return respuestaJson(false, 'Error procesando el registro: ' + error.toString());
  } finally {
    if (lockAdquirido) {
      lock.releaseLock();
    }
  }
}

function buscarFilaProductor(sheet, dni, nroRegistro) {
  const lastRow = sheet.getLastRow();
  if (lastRow < FILA_INICIO_DATOS) {
    return { fila: 0, error: 'No se encontró la fila del productor para actualizar.' };
  }

  const strDni = normalizarIdentificador(dni);
  const strNro = normalizarIdentificador(nroRegistro);
  if (!strDni && !strNro) {
    return {
      fila: 0,
      error: 'La actualización requiere DNI o Nº de Registro para identificar la fila.',
    };
  }

  const numRows = lastRow - FILA_INICIO_DATOS + 1;
  const data = sheet.getRange(FILA_INICIO_DATOS, 1, numRows, 3).getValues();
  const coincidenciasNro = [];
  const coincidenciasDni = [];

  for (let i = 0; i < data.length; i++) {
    const celdaNro = normalizarIdentificador(data[i][0]);
    const celdaDni = normalizarIdentificador(data[i][2]);
    const fila = FILA_INICIO_DATOS + i;
    if (strNro && celdaNro === strNro) coincidenciasNro.push(fila);
    if (strDni && celdaDni === strDni) coincidenciasDni.push(fila);
  }

  if (coincidenciasNro.length > 1 || coincidenciasDni.length > 1) {
    return {
      fila: 0,
      error: 'La búsqueda coincide con varias filas; no se modificó la hoja.',
    };
  }
  if (
    coincidenciasNro.length === 1 &&
    coincidenciasDni.length === 1 &&
    coincidenciasNro[0] !== coincidenciasDni[0]
  ) {
    return {
      fila: 0,
      error: 'El DNI y el Nº de Registro apuntan a filas distintas; no se modificó la hoja.',
    };
  }
  if (coincidenciasNro.length === 1) return { fila: coincidenciasNro[0] };
  if (coincidenciasDni.length === 1) return { fila: coincidenciasDni[0] };

  return {
    fila: 0,
    error: 'No se encontró una fila que coincida con los identificadores; no se creó una fila nueva.',
  };
}

function normalizarIdentificador(valor) {
  return valor === undefined || valor === null ? '' : String(valor).trim();
}

function obtenerSiguienteFilaLibre(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow < FILA_INICIO_DATOS) return FILA_INICIO_DATOS;

  const numRows = lastRow - FILA_INICIO_DATOS + 1;
  const data = sheet.getRange(FILA_INICIO_DATOS, 2, numRows, 1).getValues();
  let ultimaFilaConDatos = FILA_INICIO_DATOS - 1;
  let vaciasConsecutivas = 0;

  for (let i = 0; i < data.length; i++) {
    const nombre = data[i][0] ? String(data[i][0]).trim() : '';
    if (nombre !== '') {
      ultimaFilaConDatos = FILA_INICIO_DATOS + i;
      vaciasConsecutivas = 0;
    } else {
      vaciasConsecutivas++;
      if (vaciasConsecutivas >= 5 && ultimaFilaConDatos >= FILA_INICIO_DATOS) {
        break;
      }
    }
  }

  return ultimaFilaConDatos + 1;
}

function aplicarDatosEnFila(sheet, fila, p, esActualizacion) {
  if (!esActualizacion && fila > FILA_INICIO_DATOS) {
    sheet.getRange(fila - 1, 1, 1, COLUMNAS_REGISTRO).copyTo(
      sheet.getRange(fila, 1, 1, COLUMNAS_REGISTRO),
      SpreadsheetApp.CopyPasteType.PASTE_FORMAT,
      false
    );
  }

  const rango = sheet.getRange(fila, 1, 1, COLUMNAS_REGISTRO);
  const valores = rango.getValues()[0];
  const formulas = rango.getFormulas()[0];

  for (let i = 0; i < formulas.length; i++) {
    if (formulas[i]) valores[i] = formulas[i];
  }

  function poner(colIndex, valor) {
    if (valor === undefined || valor === null) return;
    if (esActualizacion && valor === '') return;
    valores[colIndex - 1] = valor;
  }

  function marcarX(colIndex, condicion) {
    if (condicion === true) {
      valores[colIndex - 1] = 'X';
    } else if (!esActualizacion && condicion === false) {
      valores[colIndex - 1] = '';
    }
  }

  if (p.nroRegistro) {
    poner(1, p.nroRegistro);
  } else if (!esActualizacion) {
    poner(1, fila - FILA_INICIO_DATOS + 1);
  }

  poner(2, p.apellidoNombre);
  poner(3, p.dni);
  poner(4, p.fechaNacimiento);
  poner(5, p.nombreEmprendimiento);
  poner(6, p.domicilioEmprendimiento);
  poner(7, p.domicilioParticular);
  poner(8, p.distrito);
  poner(9, p.telefono);

  if (p.genero === 'FEM') {
    valores[9] = 'X';
    valores[10] = '';
  } else if (p.genero === 'MASC') {
    valores[9] = '';
    valores[10] = 'X';
  }

  if (p.resideEnPropiedad === 'SI') {
    valores[16] = 'X';
    valores[17] = '';
  } else if (p.resideEnPropiedad === 'NO') {
    valores[16] = '';
    valores[17] = 'X';
  }

  if (p.situacionTenencia) {
    valores[18] = p.situacionTenencia === 'TITULO' ? 'X' : '';
    valores[19] = p.situacionTenencia === 'PREST' ? 'X' : '';
    valores[20] = p.situacionTenencia === 'ALQ' ? 'X' : '';
    valores[21] = p.situacionTenencia === 'SUCES' ? 'X' : '';
  }

  if (p.supTotal !== '' && p.supTotal !== undefined && p.supTotal !== null) {
    poner(29, Number(p.supTotal));
  }
  poner(30, p.observaciones);
  poner(31, 'VID');
  poner(32, p.variedad);

  if (p.supM2 !== '' && p.supM2 !== undefined && p.supM2 !== null) {
    poner(33, Number(p.supM2));
  }

  if (p.destino === 'VENTA') {
    valores[34] = 'X';
    valores[35] = '';
  } else if (p.destino === 'AUTOCONS') {
    valores[34] = '';
    valores[35] = 'X';
  }

  if (p.riego) {
    valores[36] = p.riego === 'MANTO' ? 'X' : '';
    valores[37] = p.riego === 'GOTEO' ? 'X' : '';
    valores[38] = p.riego === 'ASPERSION' ? 'X' : '';
    valores[39] = p.riego === 'COMPLEM' ? 'X' : '';
  }

  if (p.maquinaria) {
    valores[40] = p.maquinaria === 'PROPIA' ? 'X' : '';
    valores[41] = p.maquinaria === 'ALQUILADA' ? 'X' : '';
  }

  if (p.factoresClimaticos) {
    marcarX(43, p.factoresClimaticos.heladasTardias);
    marcarX(44, p.factoresClimaticos.lluvia);
    marcarX(45, p.factoresClimaticos.granizo);
    marcarX(46, p.factoresClimaticos.zonda);
    marcarX(47, p.factoresClimaticos.zondaTardio);
  }

  if (p.nivelDano) {
    valores[47] = p.nivelDano === 'BAJO' ? 'X' : '';
    valores[48] = p.nivelDano === 'MEDIO' ? 'X' : '';
    valores[49] = p.nivelDano === 'ALTO' ? 'X' : '';
  }

  rango.setValues([valores]);
  sheet.getRange(fila, 34).setFormula('=AG' + fila + '/10000');
}

function respuestaJson(success, mensaje, extras) {
  const salida = {
    success: success,
    mensaje: mensaje,
    timestamp: new Date().toISOString(),
  };

  if (extras) {
    Object.keys(extras).forEach(function (key) {
      salida[key] = extras[key];
    });
  }

  return ContentService.createTextOutput(JSON.stringify(salida))
    .setMimeType(ContentService.MimeType.JSON);
}
