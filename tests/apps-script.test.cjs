const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8');

function createHarness({ lockAcquired = true, initialRows = [] } = {}) {
  const values = Array.from({ length: 5 }, () => Array(50).fill(''));
  const formulas = Array.from({ length: 5 }, () => Array(50).fill(''));
  initialRows.forEach((row, index) => {
    values.push([...row.values]);
    formulas.push(row.formulas ? [...row.formulas] : Array(50).fill(''));
  });

  const counters = {
    copyTo: 0,
    setFormula: 0,
    setValues: 0,
    releaseLock: 0,
  };

  function ensureRow(rowIndex) {
    while (values.length < rowIndex) {
      values.push(Array(50).fill(''));
      formulas.push(Array(50).fill(''));
    }
  }

  const sheet = {
    getLastRow() {
      for (let i = values.length - 1; i >= 0; i--) {
        if (values[i].some((value) => value !== '') || formulas[i].some(Boolean)) return i + 1;
      }
      return 0;
    },
    getRange(row, column, numRows = 1, numColumns = 1) {
      return {
        getValues() {
          const result = [];
          for (let r = 0; r < numRows; r++) {
            ensureRow(row + r);
            result.push(values[row + r - 1].slice(column - 1, column - 1 + numColumns));
          }
          return result;
        },
        getFormulas() {
          const result = [];
          for (let r = 0; r < numRows; r++) {
            ensureRow(row + r);
            result.push(formulas[row + r - 1].slice(column - 1, column - 1 + numColumns));
          }
          return result;
        },
        setValues(matrix) {
          counters.setValues++;
          matrix.forEach((rowValues, rowOffset) => {
            ensureRow(row + rowOffset);
            rowValues.forEach((value, columnOffset) => {
              const targetRow = row + rowOffset - 1;
              const targetColumn = column + columnOffset - 1;
              values[targetRow][targetColumn] = value;
              formulas[targetRow][targetColumn] =
                typeof value === 'string' && value.startsWith('=') ? value : '';
            });
          });
        },
        setFormula(formula) {
          counters.setFormula++;
          ensureRow(row);
          formulas[row - 1][column - 1] = formula;
        },
        copyTo() {
          counters.copyTo++;
        },
      };
    },
    readCell(row, column) {
      ensureRow(row);
      return values[row - 1][column - 1];
    },
    readFormula(row, column) {
      ensureRow(row);
      return formulas[row - 1][column - 1];
    },
  };

  let spreadsheetLookups = 0;
  const context = {
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput(content) {
        return {
          content,
          setMimeType(mimeType) {
            this.mimeType = mimeType;
            return this;
          },
          getContent() {
            return this.content;
          },
        };
      },
    },
    LockService: {
      getScriptLock() {
        return {
          tryLock() {
            return lockAcquired;
          },
          releaseLock() {
            counters.releaseLock++;
          },
        };
      },
    },
    SpreadsheetApp: {
      CopyPasteType: { PASTE_FORMAT: 'PASTE_FORMAT' },
      getActiveSpreadsheet() {
        spreadsheetLookups++;
        return {
          getSheetByName() {
            return sheet;
          },
        };
      },
    },
  };

  vm.createContext(context);
  vm.runInContext(script, context);

  return {
    counters,
    doPost: context.doPost,
    getSpreadsheetLookups: () => spreadsheetLookups,
    sheet,
  };
}

function makeExistingRow({ nroRegistro = '3705', dni = '12345678' } = {}) {
  const values = Array(50).fill('');
  const formulas = Array(50).fill('');
  values[0] = nroRegistro;
  values[1] = 'PRODUCTOR DE PRUEBA';
  values[2] = dni;
  values[7] = 'ANILLACO';
  values[33] = 0.1;
  formulas[33] = '=AG6/10000';
  return { values, formulas };
}

function post(doPost, payload) {
  const response = doPost({ postData: { contents: JSON.stringify(payload) } });
  return JSON.parse(response.getContent());
}

test('updates the matching existing row with one batch write and preserves its formula', () => {
  const harness = createHarness({ initialRows: [makeExistingRow()] });

  const result = post(harness.doPost, {
    tipoTramite: 'ACTUALIZACION',
    nroRegistro: '3705',
    dni: '12345678',
    distrito: 'TINOGASTA',
  });

  assert.equal(result.success, true);
  assert.equal(result.fila, 6);
  assert.equal(result.tipoTramite, 'ACTUALIZACION');
  assert.equal(harness.sheet.readCell(6, 8), 'TINOGASTA');
  assert.equal(harness.sheet.readFormula(6, 34), '=AG6/10000');
  assert.equal(harness.counters.setValues, 1);
  assert.equal(harness.counters.releaseLock, 1);
  assert.equal(harness.sheet.getLastRow(), 6);
});

test('does not append a new row when an update has no matching producer', () => {
  const harness = createHarness({ initialRows: [makeExistingRow()] });

  const result = post(harness.doPost, {
    tipoTramite: 'ACTUALIZACION',
    nroRegistro: '9999',
    dni: '99999999',
    distrito: 'TINOGASTA',
  });

  assert.equal(result.success, false);
  assert.match(result.mensaje, /no se creó una fila nueva/i);
  assert.equal(harness.sheet.getLastRow(), 6);
  assert.equal(harness.counters.setValues, 0);
});

test('keeps new ALTA requests on the append path', () => {
  const harness = createHarness({ initialRows: [makeExistingRow()] });

  const result = post(harness.doPost, {
    tipoTramite: 'ALTA',
    nroRegistro: '',
    dni: '87654321',
    apellidoNombre: 'NUEVO PRODUCTOR DE PRUEBA',
    distrito: 'TINOGASTA',
  });

  assert.equal(result.success, true);
  assert.equal(result.fila, 7);
  assert.equal(result.tipoTramite, 'ALTA');
  assert.equal(harness.sheet.readCell(7, 2), 'NUEVO PRODUCTOR DE PRUEBA');
  assert.equal(harness.counters.setValues, 1);
  assert.equal(harness.counters.copyTo, 1);
});

test('refuses identifiers that point to different rows', () => {
  const harness = createHarness({
    initialRows: [
      makeExistingRow({ nroRegistro: '3705', dni: '11111111' }),
      makeExistingRow({ nroRegistro: '3706', dni: '22222222' }),
    ],
  });

  const result = post(harness.doPost, {
    tipoTramite: 'ACTUALIZACION',
    nroRegistro: '3705',
    dni: '22222222',
    distrito: 'TINOGASTA',
  });

  assert.equal(result.success, false);
  assert.match(result.mensaje, /apuntan a filas distintas/i);
  assert.equal(harness.counters.setValues, 0);
});

test('does not write or release an unacquired lock', () => {
  const harness = createHarness({
    lockAcquired: false,
    initialRows: [makeExistingRow()],
  });

  const result = post(harness.doPost, {
    tipoTramite: 'ACTUALIZACION',
    nroRegistro: '3705',
    dni: '12345678',
    distrito: 'TINOGASTA',
  });

  assert.equal(result.success, false);
  assert.match(result.mensaje, /otra operación en curso/i);
  assert.equal(harness.getSpreadsheetLookups(), 0);
  assert.equal(harness.counters.setValues, 0);
  assert.equal(harness.counters.releaseLock, 0);
});
