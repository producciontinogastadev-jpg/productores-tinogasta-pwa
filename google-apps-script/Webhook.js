/**
 * WEBHOOK DE GOOGLE APPS SCRIPT PARA LA PWA DE PRODUCTORES DE TINOGASTA
 * Pasantía / Secretaría de Producción de Tinogasta - Piloto VID
 * 
 * INSTRUCCIONES DE INSTALACIÓN EN GOOGLE SHEETS:
 * 1. Abrir la hoja de cálculo "2022 REGISTRO DE PRODUCTORES TINOGASTA NV" en Google Drive (convertida a Google Sheets).
 * 2. Ir al menú superior: Extensiones > Apps Script.
 * 3. Borrar el código de ejemplo que aparezca y pegar TODO este archivo.
 * 4. Guardar (icono de disco o Ctrl+S).
 * 5. Clic en "Implementar" (botón azul arriba a la derecha) > "Nueva implementación".
 * 6. En el engranaje tipo seleccionar: "Aplicación web".
 * 7. Configuración:
 *    - Descripción: "Webhook PWA Tinogasta"
 *    - Ejecutar como: "Yo" (tu cuenta de correo)
 *    - Quién tiene acceso: "Cualquier usuario" (Anyone) -> IMPORTANTE para que la PWA pueda enviar datos
 * 8. Clic en "Implementar" y autorizar los permisos si Google lo solicita.
 * 9. Copiar la "URL de la aplicación web" (termina en /exec) y pegarla en el archivo .env.local de la PWA.
 */

const NOMBRE_HOJA = 'REGISTRO';
const FILA_INICIO_DATOS = 6; // Fila donde inician los datos reales (filas 1 a 5 son encabezados)
const COL_OBSERVACIONES = 30; // Col AD: Observaciones
const PREFIJO_BAJA = '[BAJA LOGICA]';
const PREFIJO_RESTAURADO = '[RESTAURADO]';

/**
 * Endpoint GET: Para verificar rápidamente desde el navegador que el webhook está funcionando
 */
function doGet(e) {
  var accion = e && e.parameter ? String(e.parameter.action || '') : '';

  if (accion === 'buscar') {
    return buscarProductoresEnPadron(e);
  }

  if (accion === 'detalle') {
    return obtenerDetalleEnPadron(e);
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(NOMBRE_HOJA);

  var info = {
    status: 'online',
    servicio: 'Webhook PWA Productores Tinogasta',
    hoja: NOMBRE_HOJA,
    totalFilas: sheet ? sheet.getLastRow() : 0,
    acciones: ['buscar', 'detalle'],
    timestamp: new Date().toISOString()
  };

  return ContentService.createTextOutput(JSON.stringify(info))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Endpoint POST: Recibe el registro desde la PWA (al confirmar en panel administrativo)
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  // Bloquear por hasta 30 segundos para evitar colisiones si se confirman varios registros simultáneos
  lock.tryLock(30000);

  try {
    if (!e || !e.postData || !e.postData.contents) {
      return respuestaJson(false, 'No se recibieron datos en la petición');
    }

    var payload = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(NOMBRE_HOJA);

    if (!sheet) {
      return respuestaJson(false, 'No se encontró la hoja "' + NOMBRE_HOJA + '" en la planilla');
    }

    var tipoTramite = payload.tipoTramite || 'ALTA';
    var filaDestino = -1;
    var esActualizacion = false;

    // Si el cliente ya conoce la fila (por ejemplo, edición de un registro confirmado),
    // se actualiza exactamente esa fila para no crear duplicados.
    var filaConocida = Number(payload.filaSheets);
    var lastRow = sheet.getLastRow();
    if (filaConocida >= FILA_INICIO_DATOS && filaConocida <= Math.max(lastRow, FILA_INICIO_DATOS)) {
      filaDestino = filaConocida;
      esActualizacion = true;
    }

    // BAJA lógica y RESTAURACIÓN: sólo marcan el estado en Observaciones de la fila existente.
    if (tipoTramite === 'BAJA' || tipoTramite === 'RESTAURACION') {
      if (filaDestino <= 0) {
        filaDestino = buscarFilaProductor(sheet, payload.dni, payload.nroRegistro, payload.apellidoNombre);
      }
      if (filaDestino <= 0) {
        return respuestaJson(
          false,
          'No se encontró el productor en la planilla para registrar la ' +
            (tipoTramite === 'BAJA' ? 'baja lógica' : 'restauración') + '.'
        );
      }

      marcarEstadoEnFila(sheet, filaDestino, tipoTramite, payload.observaciones);

      return respuestaJson(
        true,
        tipoTramite === 'BAJA'
          ? 'Baja lógica registrada en la planilla'
          : 'Restauración registrada en la planilla',
        {
          fila: filaDestino,
          tipoTramite: tipoTramite,
          dni: payload.dni,
          productor: payload.apellidoNombre
        }
      );
    }

    // Si es ACTUALIZACIÓN, buscar la fila existente por DNI, Nº de registro o nombre.
    if (filaDestino <= 0 && (tipoTramite === 'ACTUALIZACION' || payload.productorExistenteId)) {
      filaDestino = buscarFilaProductor(sheet, payload.dni, payload.nroRegistro, payload.apellidoNombre);
      if (filaDestino > 0) {
        esActualizacion = true;
      } else {
        return respuestaJson(
          false,
          'No se encontró el productor en la planilla (DNI, Nº de registro o nombre). No se creó una fila nueva para evitar duplicados.'
        );
      }
    }

    // Si es ALTA, calcular la siguiente fila libre
    if (filaDestino <= 0) {
      filaDestino = obtenerSiguienteFilaLibre(sheet);
    }

    // Escribir los datos en las columnas A hasta AV respetando el mapeo oficial
    aplicarDatosEnFila(sheet, filaDestino, payload, esActualizacion);

    // Borrado explícito de campos que el administrador vació en la interfaz
    if (payload.camposLimpiar && payload.camposLimpiar.length > 0) {
      limpiarCamposEnFila(sheet, filaDestino, payload.camposLimpiar);
    }

    return respuestaJson(true, 'Registro guardado con éxito en Sheets', {
      fila: filaDestino,
      tipoTramite: esActualizacion ? 'ACTUALIZACION' : 'ALTA',
      dni: payload.dni,
      productor: payload.apellidoNombre
    });

  } catch (error) {
    return respuestaJson(false, 'Error procesando registro: ' + error.toString());
  } finally {
    lock.releaseLock();
  }
}

/**
 * Busca una fila por DNI (Columna C = 3), Nro de Registro (Columna A = 1) o nombre (Columna B = 2).
 * Los DNI se comparan sólo por dígitos y los textos normalizados (sin tildes, mayúsculas ni espacios extra).
 */
function buscarFilaProductor(sheet, dni, nroRegistro, apellidoNombre) {
  var lastRow = sheet.getLastRow();
  if (lastRow < FILA_INICIO_DATOS) return -1;

  var numRows = lastRow - FILA_INICIO_DATOS + 1;
  // Leemos columnas A a C (Nro Registro, Apellido, DNI)
  var data = sheet.getRange(FILA_INICIO_DATOS, 1, numRows, 3).getValues();

  var strDni = normalizarDni(dni);
  var strNro = normalizarTexto(nroRegistro);
  var strNombre = normalizarTexto(apellidoNombre);

  for (var i = 0; i < data.length; i++) {
    var filaActual = FILA_INICIO_DATOS + i;
    var celdaNro = normalizarTexto(data[i][0]);
    var celdaNombre = normalizarTexto(data[i][1]);
    var celdaDni = normalizarDni(data[i][2]);

    if (strDni && celdaDni === strDni) {
      return filaActual;
    }
    if (strNro && celdaNro === strNro) {
      return filaActual;
    }
    if (strNombre && celdaNombre === strNombre) {
      return filaActual;
    }
  }

  return -1;
}

/**
 * Encuentra la siguiente fila libre al final del bloque principal de productores.
 * Evita huecos aislados accidentales en el medio (como filas borradas) y evita
 * saltar al final de las 10.000 filas con formato residual.
 */
function obtenerSiguienteFilaLibre(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow < FILA_INICIO_DATOS) return FILA_INICIO_DATOS;

  var numRows = lastRow - FILA_INICIO_DATOS + 1;
  // Leemos la Columna B (Apellido y Nombre)
  var data = sheet.getRange(FILA_INICIO_DATOS, 2, numRows, 1).getValues();

  var ultimaFilaConDatos = FILA_INICIO_DATOS - 1;
  var vaciasConsecutivas = 0;

  for (var i = 0; i < data.length; i++) {
    var nombre = data[i][0] ? String(data[i][0]).trim() : '';
    if (nombre !== '') {
      ultimaFilaConDatos = FILA_INICIO_DATOS + i;
      vaciasConsecutivas = 0;
    } else {
      vaciasConsecutivas++;
      // Si hay más de 5 filas vacías seguidas, terminó el bloque real de productores
      if (vaciasConsecutivas >= 5 && ultimaFilaConDatos >= FILA_INICIO_DATOS) {
        break;
      }
    }
  }

  return ultimaFilaConDatos + 1;
}

/**
 * Escribe los datos en las columnas A a AX
 * Si esActualizacion es true, solo sobreescribe si el campo del payload tiene valor (regla de no borrar datos)
 */
function aplicarDatosEnFila(sheet, fila, p, esActualizacion) {
  // Si es un ALTA nueva, clonar el formato exacto (colores, bordes, fuentes) de la fila anterior
  if (!esActualizacion && fila > FILA_INICIO_DATOS) {
    try {
      var filaOrigen = fila - 1;
      sheet.getRange(filaOrigen, 1, 1, 50).copyTo(
        sheet.getRange(fila, 1, 1, 50),
        SpreadsheetApp.CopyPasteType.PASTE_FORMAT,
        false
      );
    } catch (e) {
      // Si ocurre un detalle con el formato, no interrumpe la escritura de datos
    }
  }

  function poner(colIndex, valor) {
    if (valor === undefined || valor === null) return;
    if (esActualizacion && valor === '') return; // En actualización, campos vacíos conservan el dato previo
    sheet.getRange(fila, colIndex).setValue(valor);
  }

  function marcarX(colIndex, condicion) {
    if (condicion === true) {
      sheet.getRange(fila, colIndex).setValue('X');
    } else if (condicion === false) {
      // En los checkboxes, "false" es una respuesta explícita del relevamiento:
      // permite corregir una X cargada previamente.
      sheet.getRange(fila, colIndex).setValue('');
    }
  }

  // --- IDENTIFICACIÓN ---
  // Col A (1): Nº de Registro
  if (p.nroRegistro) {
    poner(1, p.nroRegistro);
  } else if (!esActualizacion) {
    poner(1, fila - FILA_INICIO_DATOS + 1); // Auto-incremental si es alta y viene vacío
  }

  // Col B (2): Apellido y Nombre
  poner(2, p.apellidoNombre);

  // Col C (3): DNI
  poner(3, p.dni);

  // Col D (4): Fecha Nacimiento
  poner(4, p.fechaNacimiento);

  // Col E (5): Nombre Emprendimiento
  poner(5, p.nombreEmprendimiento);

  // Col F (6): Domicilio Emprendimiento
  poner(6, p.domicilioEmprendimiento);

  // Col G (7): Domicilio Particular
  poner(7, p.domicilioParticular);

  // Col H (8): Distrito / Localidad
  poner(8, p.distrito);

  // Col I (9): Teléfono
  poner(9, p.telefono);

  // Col J (10): Género FEM / Col K (11): Género MASC
  if (p.genero === 'FEM') {
    sheet.getRange(fila, 10).setValue('X');
    sheet.getRange(fila, 11).setValue('');
  } else if (p.genero === 'MASC') {
    sheet.getRange(fila, 10).setValue('');
    sheet.getRange(fila, 11).setValue('X');
  }

  // --- FINCA Y TENENCIA ---
  // Col Q (17): Reside SI / Col R (18): Reside NO
  if (p.resideEnPropiedad === 'SI') {
    sheet.getRange(fila, 17).setValue('X');
    sheet.getRange(fila, 18).setValue('');
  } else if (p.resideEnPropiedad === 'NO') {
    sheet.getRange(fila, 17).setValue('');
    sheet.getRange(fila, 18).setValue('X');
  }

  // Col S (19): Título / Col T (20): Préstamo / Col U (21): Alquiler / Col V (22): Sucesión
  if (p.situacionTenencia) {
    sheet.getRange(fila, 19).setValue(p.situacionTenencia === 'TITULO' ? 'X' : '');
    sheet.getRange(fila, 20).setValue(p.situacionTenencia === 'PREST' ? 'X' : '');
    sheet.getRange(fila, 21).setValue(p.situacionTenencia === 'ALQ' ? 'X' : '');
    sheet.getRange(fila, 22).setValue(p.situacionTenencia === 'SUCES' ? 'X' : '');
  }

  // Col AC (29): Superficie Total
  if (p.supTotal !== '' && p.supTotal !== undefined) {
    poner(29, Number(p.supTotal));
  }

  // Col AD (30): Observaciones (preserva el prefijo de estado de la baja lógica)
  escribirObservaciones(sheet, fila, p.observaciones, esActualizacion);

  // --- CULTIVO VID ---
  // Col AE (31): Cultivo ('VID')
  poner(31, 'VID');

  // Col AF (32): Variedad
  poner(32, p.variedad);

  // Col AG (33): Superficie Cultivada m²
  if (p.supM2 !== '' && p.supM2 !== undefined) {
    poner(33, Number(p.supM2));
  }

  // Col AH (34): Superficie en Ha -> SE PRESERVA SIEMPRE COMO FÓRMULA OFICIAL
  sheet.getRange(fila, 34).setFormula('=AG' + fila + '/10000');

  // Col AI (35): Venta / Col AJ (36): Autoconsumo
  if (p.destino === 'VENTA') {
    sheet.getRange(fila, 35).setValue('X');
    sheet.getRange(fila, 36).setValue('');
  } else if (p.destino === 'AUTOCONS') {
    sheet.getRange(fila, 35).setValue('');
    sheet.getRange(fila, 36).setValue('X');
  }

  // Riego: Col AK (37) Manto, AL (38) Goteo, AM (39) Aspersión, AN (40) Complementario
  if (p.riego) {
    sheet.getRange(fila, 37).setValue(p.riego === 'MANTO' ? 'X' : '');
    sheet.getRange(fila, 38).setValue(p.riego === 'GOTEO' ? 'X' : '');
    sheet.getRange(fila, 39).setValue(p.riego === 'ASPERSION' ? 'X' : '');
    sheet.getRange(fila, 40).setValue(p.riego === 'COMPLEM' ? 'X' : '');
  }

  // Maquinaria: Col AO (41) Propia, Col AP (42) Alquilada
  if (p.maquinaria) {
    sheet.getRange(fila, 41).setValue(p.maquinaria === 'PROPIA' ? 'X' : '');
    sheet.getRange(fila, 42).setValue(p.maquinaria === 'ALQUILADA' ? 'X' : '');
  }

  // --- FACTORES CLIMÁTICOS ---
  // AQ (43) Heladas, AR (44) Lluvia, AS (45) Granizo, AT (46) Zonda, AU (47) Zonda tardío
  if (p.factoresClimaticos) {
    marcarX(43, p.factoresClimaticos.heladasTardias);
    marcarX(44, p.factoresClimaticos.lluvia);
    marcarX(45, p.factoresClimaticos.granizo);
    marcarX(46, p.factoresClimaticos.zonda);
    marcarX(47, p.factoresClimaticos.zondaTardio);
  }

  // Nivel de daño: AV (48) Bajo, AW (49) Medio, AX (50) Alto
  if (p.nivelDano) {
    sheet.getRange(fila, 48).setValue(p.nivelDano === 'BAJO' ? 'X' : '');
    sheet.getRange(fila, 49).setValue(p.nivelDano === 'MEDIO' ? 'X' : '');
    sheet.getRange(fila, 50).setValue(p.nivelDano === 'ALTO' ? 'X' : '');
  }
}

/**
 * Borra explícitamente en la fila las columnas asociadas a los campos indicados.
 * Se usa cuando el administrador vacía un campo con intención de borrarlo.
 */
function limpiarCamposEnFila(sheet, fila, campos) {
  var mapa = {
    nroRegistro: [1],
    apellidoNombre: [2],
    dni: [3],
    fechaNacimiento: [4],
    nombreEmprendimiento: [5],
    domicilioEmprendimiento: [6],
    domicilioParticular: [7],
    distrito: [8],
    telefono: [9],
    genero: [10, 11],
    resideEnPropiedad: [17, 18],
    situacionTenencia: [19, 20, 21, 22],
    supTotal: [29],
    variedad: [32],
    supM2: [33],
    destino: [35, 36],
    riego: [37, 38, 39, 40],
    maquinaria: [41, 42],
    factoresClimaticos: [43, 44, 45, 46, 47],
    nivelDano: [48, 49, 50]
  };

  for (var i = 0; i < campos.length; i++) {
    var campo = String(campos[i]);

    if (campo === 'observaciones') {
      // Se borra el texto pero se conserva el prefijo de estado (baja/restaurado).
      var rangoObs = sheet.getRange(fila, COL_OBSERVACIONES);
      var prefijo = prefijoEstadoDe(rangoObs.getValue());
      rangoObs.setValue(prefijo ? prefijo : '');
      continue;
    }

    var columnas = mapa[campo];
    if (!columnas) continue;
    for (var j = 0; j < columnas.length; j++) {
      sheet.getRange(fila, columnas[j]).setValue('');
    }
  }
}

/**
 * Devuelve el prefijo de estado ([BAJA LOGICA] o [RESTAURADO]) presente en un texto.
 */
function prefijoEstadoDe(texto) {
  var t = String(texto === null || texto === undefined ? '' : texto).trim();
  if (t.indexOf(PREFIJO_BAJA) === 0) return PREFIJO_BAJA;
  if (t.indexOf(PREFIJO_RESTAURADO) === 0) return PREFIJO_RESTAURADO;
  return '';
}

/**
 * Quita el prefijo de estado inicial de un texto de observaciones.
 */
function quitarPrefijoEstado(texto) {
  var t = String(texto === null || texto === undefined ? '' : texto).trim();
  var prefijo = prefijoEstadoDe(t);
  return prefijo ? t.slice(prefijo.length).trim() : t;
}

/**
 * Marca una fila como dada de baja o restaurada usando un prefijo en Observaciones (Col AD).
 */
function marcarEstadoEnFila(sheet, fila, tipoTramite, observaciones) {
  var rango = sheet.getRange(fila, COL_OBSERVACIONES);
  var textoActual = quitarPrefijoEstado(rango.getValue());
  var textoNuevo = quitarPrefijoEstado(observaciones);
  var texto = textoNuevo || textoActual;
  var prefijo = tipoTramite === 'BAJA' ? PREFIJO_BAJA : PREFIJO_RESTAURADO;

  rango.setValue((prefijo + ' ' + texto).trim());
}

/**
 * Escribe Observaciones conservando el prefijo de estado si ya existía en la fila.
 * En actualización, un campo vacío mantiene el texto previo.
 */
function escribirObservaciones(sheet, fila, observaciones, esActualizacion) {
  var rango = sheet.getRange(fila, COL_OBSERVACIONES);
  var valorActual = rango.getValue();
  var actual = String(valorActual === null || valorActual === undefined ? '' : valorActual).trim();
  var prefijoActual = prefijoEstadoDe(actual);
  var textoActual = quitarPrefijoEstado(actual);

  var nuevo = observaciones === undefined || observaciones === null ? '' : String(observaciones).trim();
  if (esActualizacion && nuevo === '') return;

  var prefijoNuevo = prefijoEstadoDe(nuevo);
  var textoNuevo = quitarPrefijoEstado(nuevo);
  var prefijo = prefijoNuevo || prefijoActual;
  var texto = textoNuevo || (esActualizacion ? textoActual : '');

  rango.setValue((prefijo ? prefijo + ' ' : '') + texto);
}

/**
 * Normaliza un texto para comparar: mayúsculas, sin tildes y con espacios simples.
 */
function normalizarTexto(valor) {
  var texto = valor === null || valor === undefined ? '' : String(valor);
  try {
    texto = texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  } catch (err) {
    // Si el entorno no soporta normalize, se compara al menos en mayúsculas.
  }
  return texto.toUpperCase().replace(/\s+/g, ' ').trim();
}

function normalizarDni(valor) {
  return String(valor === null || valor === undefined ? '' : valor).replace(/\D/g, '');
}

function celdaTieneX(valor) {
  return String(valor === null || valor === undefined ? '' : valor).trim().toUpperCase() === 'X';
}

function textoDeFila(valor) {
  if (valor === null || valor === undefined) return '';
  return String(valor).trim();
}

function numeroDeFila(valor) {
  if (valor === null || valor === undefined || valor === '') return '';
  var numero = Number(valor);
  return isNaN(numero) ? '' : numero;
}

function formatearFecha(valor) {
  if (!valor) return '';
  if (Object.prototype.toString.call(valor) === '[object Date]') {
    return Utilities.formatDate(valor, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  return String(valor).trim();
}

/**
 * Convierte una fila de la hoja REGISTRO en el objeto que consume la PWA.
 */
function mapearFilaAProductor(sheet, fila) {
  var v = sheet.getRange(fila, 1, 1, 50).getValues()[0];

  var genero = celdaTieneX(v[9]) ? 'FEM' : celdaTieneX(v[10]) ? 'MASC' : '';
  var reside = celdaTieneX(v[16]) ? 'SI' : celdaTieneX(v[17]) ? 'NO' : '';
  var tenencia = celdaTieneX(v[18]) ? 'TITULO' : celdaTieneX(v[19]) ? 'PREST' : celdaTieneX(v[20]) ? 'ALQ' : celdaTieneX(v[21]) ? 'SUCES' : '';
  var destino = celdaTieneX(v[34]) ? 'VENTA' : celdaTieneX(v[35]) ? 'AUTOCONS' : '';
  var riego = celdaTieneX(v[36]) ? 'MANTO' : celdaTieneX(v[37]) ? 'GOTEO' : celdaTieneX(v[38]) ? 'ASPERSION' : celdaTieneX(v[39]) ? 'COMPLEM' : '';
  var maquinaria = celdaTieneX(v[40]) ? 'PROPIA' : celdaTieneX(v[41]) ? 'ALQUILADA' : 'NINGUNA';
  var nivelDano = celdaTieneX(v[47]) ? 'BAJO' : celdaTieneX(v[48]) ? 'MEDIO' : celdaTieneX(v[49]) ? 'ALTO' : 'NINGUNO';

  return {
    id: 'sheet-' + fila,
    tipoTramite: 'ACTUALIZACION',
    productorExistenteId: 'sheet-' + fila,
    nroRegistro: textoDeFila(v[0]),
    apellidoNombre: textoDeFila(v[1]),
    dni: normalizarDni(v[2]),
    fechaNacimiento: formatearFecha(v[3]),
    telefono: textoDeFila(v[8]),
    distrito: textoDeFila(v[7]),
    genero: genero,
    nombreEmprendimiento: textoDeFila(v[4]),
    domicilioEmprendimiento: textoDeFila(v[5]),
    domicilioParticular: textoDeFila(v[6]),
    resideEnPropiedad: reside,
    situacionTenencia: tenencia,
    supTotal: numeroDeFila(v[28]),
    cultivo: 'VID',
    variedad: textoDeFila(v[31]),
    supM2: numeroDeFila(v[32]),
    supHa: numeroDeFila(v[33]),
    destino: destino,
    riego: riego,
    maquinaria: maquinaria,
    factoresClimaticos: {
      heladasTardias: celdaTieneX(v[42]),
      lluvia: celdaTieneX(v[43]),
      granizo: celdaTieneX(v[44]),
      zonda: celdaTieneX(v[45]),
      zondaTardio: celdaTieneX(v[46])
    },
    nivelDano: nivelDano,
    observaciones: textoDeFila(v[29]),
    estado: 'CONFIRMADO',
    creadoPor: 'Google Sheets',
    fechaCreacion: '',
    enviadoSheets: true,
    filaSheets: fila,
    historial: []
  };
}

/**
 * GET ?action=buscar&q=texto&limit=20
 * Busca productores existentes en el padrón por nombre, DNI o Nº de registro.
 */
function buscarProductoresEnPadron(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(NOMBRE_HOJA);

  if (!sheet) {
    return respuestaJson(false, 'No se encontró la hoja "' + NOMBRE_HOJA + '" en la planilla');
  }

  var consulta = e && e.parameter ? String(e.parameter.q || '') : '';
  var q = normalizarTexto(consulta);
  var qDni = normalizarDni(consulta);
  var limite = Math.min(Math.max(Number(e && e.parameter ? e.parameter.limit : 0) || 20, 1), 50);

  if (q.length < 2 && qDni.length < 2) {
    return respuestaJson(true, 'Ingresá al menos 2 caracteres para buscar', {
      productores: [],
      total: 0,
      limite: limite
    });
  }

  var lastRow = sheet.getLastRow();
  if (lastRow < FILA_INICIO_DATOS) {
    return respuestaJson(true, 'El padrón no tiene datos', {
      productores: [],
      total: 0,
      limite: limite
    });
  }

  var numRows = lastRow - FILA_INICIO_DATOS + 1;
  var data = sheet.getRange(FILA_INICIO_DATOS, 1, numRows, 3).getValues();
  var filas = [];

  for (var i = 0; i < data.length; i++) {
    var nro = normalizarTexto(data[i][0]);
    var nombre = normalizarTexto(data[i][1]);
    var dni = normalizarDni(data[i][2]);

    var coincide =
      (q && (nombre.indexOf(q) !== -1 || nro.indexOf(q) !== -1)) ||
      (qDni && dni.indexOf(qDni) !== -1);

    if (coincide) {
      filas.push(FILA_INICIO_DATOS + i);
    }
  }

  var productores = [];
  for (var j = 0; j < filas.length && productores.length < limite; j++) {
    productores.push(mapearFilaAProductor(sheet, filas[j]));
  }

  return respuestaJson(true, 'Búsqueda realizada', {
    productores: productores,
    total: filas.length,
    limite: limite
  });
}

/**
 * GET ?action=detalle&dni=...&nroRegistro=...&apellidoNombre=...
 */
function obtenerDetalleEnPadron(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(NOMBRE_HOJA);

  if (!sheet) {
    return respuestaJson(false, 'No se encontró la hoja "' + NOMBRE_HOJA + '" en la planilla');
  }

  var dni = e && e.parameter ? e.parameter.dni : '';
  var nroRegistro = e && e.parameter ? e.parameter.nroRegistro : '';
  var nombre = e && e.parameter ? e.parameter.apellidoNombre : '';

  if (!normalizarDni(dni) && !normalizarTexto(nroRegistro) && !normalizarTexto(nombre)) {
    return respuestaJson(false, 'Indicá DNI, Nº de registro o nombre');
  }

  var fila = buscarFilaProductor(sheet, dni, nroRegistro, nombre);
  if (fila <= 0) {
    return respuestaJson(false, 'Productor no encontrado en la planilla');
  }

  return respuestaJson(true, 'Productor encontrado', {
    productor: mapearFilaAProductor(sheet, fila)
  });
}

/**
 * Función auxiliar para generar la respuesta JSON
 */
function respuestaJson(success, mensaje, extras) {
  var salida = {
    success: success,
    mensaje: mensaje,
    timestamp: new Date().toISOString()
  };

  if (extras) {
    for (var k in extras) {
      salida[k] = extras[k];
    }
  }

  return ContentService.createTextOutput(JSON.stringify(salida))
    .setMimeType(ContentService.MimeType.JSON);
}
