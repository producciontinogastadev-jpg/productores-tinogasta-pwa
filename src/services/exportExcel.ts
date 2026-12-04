import ExcelJS from 'exceljs';
import type { RegistroProductorVid } from '../types';

const ENCABEZADOS = [
  'Nº de Registro',
  'Apellido y Nombre',
  'DNI',
  'Fecha de nacimiento',
  'Teléfono',
  'Distrito / Localidad',
  'Género',
  'Nombre del emprendimiento',
  'Domicilio del emprendimiento',
  'Domicilio particular',
  'Reside en la propiedad',
  'Situación de tenencia',
  'Superficie total del terreno',
  'Cultivo',
  'Tipo / variedad',
  'Superficie cultivada (m²)',
  'Superficie cultivada (ha)',
  'Destino de producción',
  'Sistema de riego',
  'Maquinaria',
  'Heladas tardías',
  'Lluvia',
  'Granizo',
  'Viento Zonda',
  'Zonda tardío',
  'Nivel de daño',
  'Observaciones',
];

const SI_NO = (valor: boolean): string => (valor ? 'Sí' : 'No');

export function obtenerRegistrosExportables(
  registros: RegistroProductorVid[]
): RegistroProductorVid[] {
  return registros.filter((registro) => registro.estado === 'CONFIRMADO');
}

export async function generarExcelRegistros(
  registros: RegistroProductorVid[]
): Promise<ArrayBuffer> {
  const confirmados = obtenerRegistrosExportables(registros);
  if (confirmados.length === 0) {
    throw new Error('No hay registros confirmados para exportar.');
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'PWA Productores Tinogasta';
  workbook.created = new Date();

  const hoja = workbook.addWorksheet('VID confirmados');
  hoja.columns = ENCABEZADOS.map((header) => ({
    header,
    width: Math.min(Math.max(header.length + 3, 14), 32),
  }));
  hoja.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  hoja.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF6B1825' },
  };
  hoja.views = [{ state: 'frozen', ySplit: 1 }];
  hoja.autoFilter = { from: 'A1', to: 'AA1' };

  confirmados.forEach((registro) => {
    hoja.addRow([
      registro.nroRegistro,
      registro.apellidoNombre,
      registro.dni,
      registro.fechaNacimiento,
      registro.telefono,
      registro.distrito,
      registro.genero === 'FEM' ? 'Femenino' : registro.genero === 'MASC' ? 'Masculino' : '',
      registro.nombreEmprendimiento,
      registro.domicilioEmprendimiento,
      registro.domicilioParticular,
      registro.resideEnPropiedad === 'SI'
        ? 'Sí'
        : registro.resideEnPropiedad === 'NO'
          ? 'No'
          : '',
      {
        TITULO: 'Título',
        PREST: 'Préstamo',
        ALQ: 'Alquiler',
        SUCES: 'Sucesión',
        '': '',
      }[registro.situacionTenencia] ?? '',
      registro.supTotal === '' ? null : registro.supTotal,
      registro.cultivo,
      registro.variedad,
      registro.supM2 === '' ? null : registro.supM2,
      registro.supHa === '' ? null : registro.supHa,
      registro.destino === 'VENTA'
        ? 'Venta'
        : registro.destino === 'AUTOCONS'
          ? 'Autoconsumo'
          : '',
      {
        MANTO: 'Manto',
        GOTEO: 'Goteo',
        ASPERSION: 'Aspersión',
        COMPLEM: 'Complementario',
        '': '',
      }[registro.riego] ?? '',
      {
        PROPIA: 'Propia',
        ALQUILADA: 'Alquilada',
        NINGUNA: 'Sin maquinaria',
        '': '',
      }[registro.maquinaria] ?? '',
      SI_NO(registro.factoresClimaticos.heladasTardias),
      SI_NO(registro.factoresClimaticos.lluvia),
      SI_NO(registro.factoresClimaticos.granizo),
      SI_NO(registro.factoresClimaticos.zonda),
      SI_NO(registro.factoresClimaticos.zondaTardio),
      {
        NINGUNO: 'Sin daño',
        BAJO: 'Bajo',
        MEDIO: 'Medio',
        ALTO: 'Alto',
        '': '',
      }[registro.nivelDano] ?? '',
      registro.observaciones,
    ]);
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const bytes = new Uint8Array(buffer);
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
}

export async function descargarRegistrosExcel(
  registros: RegistroProductorVid[]
): Promise<void> {
  const contenido = await generarExcelRegistros(registros);
  const archivo = new Blob([contenido], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(archivo);
  const enlace = document.createElement('a');
  const ahora = new Date();
  const fecha = [
    ahora.getFullYear(),
    String(ahora.getMonth() + 1).padStart(2, '0'),
    String(ahora.getDate()).padStart(2, '0'),
  ].join('-');

  enlace.href = url;
  enlace.download = `productores-vid-confirmados-${fecha}.xlsx`;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
