import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { generarExcelRegistros, obtenerRegistrosExportables } from '../src/services/exportExcel.ts';

function registro(estado, overrides = {}) {
  return {
    id: `${estado}-1`,
    tipoTramite: 'ALTA',
    nroRegistro: '0007',
    apellidoNombre: 'PRODUCTOR DE PRUEBA',
    dni: '00123456',
    fechaNacimiento: '1980-01-02',
    telefono: '03837-123456',
    distrito: 'TINOGASTA',
    genero: 'FEM',
    nombreEmprendimiento: 'FINCA DE PRUEBA',
    domicilioEmprendimiento: '',
    domicilioParticular: '',
    resideEnPropiedad: 'SI',
    situacionTenencia: 'TITULO',
    supTotal: 1.5,
    cultivo: 'VID',
    variedad: 'MALBEC',
    supM2: 1200,
    supHa: 0.12,
    destino: 'VENTA',
    riego: 'GOTEO',
    maquinaria: 'PROPIA',
    factoresClimaticos: {
      heladasTardias: false,
      lluvia: true,
      granizo: false,
      zonda: false,
      zondaTardio: false,
    },
    nivelDano: 'BAJO',
    observaciones: '=HYPERLINK("https://example.invalid","texto")',
    estado,
    creadoPor: 'agente-demo',
    fechaCreacion: '2026-12-03T00:00:00.000Z',
    enviadoSheets: false,
    historial: [],
    ...overrides,
  };
}

test('exports only confirmed records and keeps identifiers as text', async () => {
  const registros = [
    registro('CONFIRMADO'),
    registro('PENDIENTE'),
    registro('INACTIVO'),
  ];

  assert.equal(obtenerRegistrosExportables(registros).length, 1);

  const buffer = await generarExcelRegistros(registros);
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const hoja = workbook.getWorksheet('VID confirmados');

  assert.ok(hoja);
  assert.equal(hoja.rowCount, 2);
  assert.equal(hoja.getCell('A1').value, 'Nº de Registro');
  assert.equal(hoja.getCell('A2').value, '0007');
  assert.equal(hoja.getCell('C2').value, '00123456');
  assert.equal(hoja.getCell('Q2').value, 0.12);
  assert.equal(
    hoja.getCell('AA2').value,
    '=HYPERLINK("https://example.invalid","texto")'
  );
});

test('refuses to create an empty workbook when no records are confirmed', async () => {
  await assert.rejects(
    generarExcelRegistros([registro('PENDIENTE')]),
    /No hay registros confirmados/
  );
});
