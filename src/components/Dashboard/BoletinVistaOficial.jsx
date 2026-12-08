import React from 'react';

/**
 * Componente BoletinVistaOficial
 * -------------------------------------------------------------
 * Renderiza el Boletín de Calificaciones oficial de la institución U.E.P. Francisca Elena Burgos Delmoral
 * con el diseño exacto de la foto provista.
 */
const BoletinVistaOficial = ({ student = {}, grades = [], docenteGuia = '' }) => {
  // Calcular año escolar dinámicamente
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0-indexed
  // Si estamos entre Septiembre y Diciembre, el año escolar es currentYear - (currentYear+1)
  // Si estamos entre Enero y Agosto, el año escolar es (currentYear-1) - currentYear
  const yearStart = currentMonth >= 8 ? currentYear : currentYear - 1;
  const yearEnd = yearStart + 1;
  const anoEscolar = `${yearStart} - ${yearEnd}`;

  // Resolver sección del estudiante
  const seccionEstudiante = student.section || '';

  // Resolver grado del estudiante formateado
  const formatGrade = (grade) => {
    if (!grade) return '';
    const g = String(grade).replace(/[^0-9]/g, '');
    if (!g) return String(grade).toUpperCase();
    const num = parseInt(g);
    switch(num) {
      case 1: return '1ER AÑO';
      case 2: return '2DO AÑO';
      case 3: return '3ER AÑO';
      case 4: return '4TO AÑO';
      case 5: return '5TO AÑO';
      default: return `${num}° AÑO`;
    }
  };
  const gradoFormateado = formatGrade(student.grade);

  // Función de normalización para búsquedas
  const normalize = (str) => {
    if (!str) return '';
    return str.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  };

  const isQualitativeSubject = (subjectName) => {
    if (!subjectName) return false;
    const name = subjectName.toLowerCase();
    return name.includes('orientaci') || name.includes('participaci') || name.includes('grupo') || name.includes('juegos didacticos') || name.includes('turismo') || name.includes('frances') || name.includes('informatica');
  };

  const mapLiteralToNumeric = (literal) => {
    switch (literal) {
      case 'A': return 20;
      case 'B': return 16;
      case 'C': return 12;
      case 'D': return 8;
      case 'E': return 4;
      default: return null;
    }
  };

  const mapNumericToLiteral = (numeric) => {
    if (numeric === null || numeric === undefined || numeric === '') return '';
    const num = Number(numeric);
    if (num >= 18) return 'A';
    if (num >= 14) return 'B';
    if (num >= 10) return 'C';
    if (num >= 6) return 'D';
    return 'E';
  };

  // Extraer calificaciones para un área específica
  const getSubjectMoments = (subjectKey) => {
    const normalizeKey = normalize(subjectKey);

    // Filtrar las calificaciones que coincidan con la materia
    const matches = grades.filter(g => {
      const dbSub = normalize(g.subject || g.materia);
      if (dbSub === normalizeKey) return true;
      if (normalizeKey === 'ingles y otras lenguas extranjeras' && dbSub === 'ingles') return true;
      if (normalizeKey === 'educacion fisica' && dbSub === 'educacion fisica') return true;
      if (normalizeKey === 'orientacion y convivencia' && (dbSub === 'orientacion' || dbSub === 'orientacion y convivencia')) return true;
      return false;
    });

    const isQual = isQualitativeSubject(subjectKey);

    const m1_row = matches.find(g => g.term === '1er Lapso' || g.term === 'Primer Momento');
    const m2_row = matches.find(g => g.term === '2do Lapso' || g.term === 'Segundo Momento');
    const m3_row = matches.find(g => g.term === '3er Lapso' || g.term === 'Tercer Momento');
    const rev_row = matches.find(g => g.term === 'Revisión');

    let m1 = '-', m2 = '-', m3 = '-', rev = '-', fin = '-';

    if (isQual) {
      m1 = m1_row?.partial_scores?.[0] || (m1_row?.score ? mapNumericToLiteral(m1_row.score) : '-');
      m2 = m2_row?.partial_scores?.[0] || (m2_row?.score ? mapNumericToLiteral(m2_row.score) : '-');
      m3 = m3_row?.partial_scores?.[0] || (m3_row?.score ? mapNumericToLiteral(m3_row.score) : '-');

      const lits = [m1, m2, m3].filter(v => ['A', 'B', 'C', 'D', 'E'].includes(v));
      if (lits.length > 0) {
        const sum = lits.reduce((acc, lit) => acc + mapLiteralToNumeric(lit), 0);
        fin = mapNumericToLiteral(sum / lits.length);
      }
    } else {
      m1 = m1_row?.score !== undefined && m1_row?.score !== null ? String(m1_row.score) : '-';
      m2 = m2_row?.score !== undefined && m2_row?.score !== null ? String(m2_row.score) : '-';
      m3 = m3_row?.score !== undefined && m3_row?.score !== null ? String(m3_row.score) : '-';
      rev = rev_row?.score !== undefined && rev_row?.score !== null ? String(rev_row.score) : '-';

      const scores = [m1, m2, m3].filter(s => s !== '-' && !isNaN(Number(s))).map(s => Number(s));
      if (scores.length > 0) {
        fin = (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2);
      }
    }

    return { m1, m2, m3, rev, fin, isQual };
  };

  // Áreas del plan de estudio oficial
  const AREAS = [
    { key: 'Castellano', label: 'Castellano' },
    { key: 'Inglés y otras lenguas extranjeras', label: 'Inglés y otras lenguas extranjeras' },
    { key: 'Matemáticas', label: 'Matemáticas' },
    { key: 'Educación física', label: 'Educación física' },
    { key: 'Física', label: 'Física' },
    { key: 'Química', label: 'Química' },
    { key: 'Biología', label: 'Biología' },
    { key: 'Ciencias de la Tierra', label: 'Ciencias de la Tierra' },
    { key: 'Geografía, Historia y Ciudadanía', label: 'Geografía, Historia y Ciudadanía' },
    { key: 'Formación para la Soberanía Nacional', label: 'Formación para la Soberanía Nacional' },
    { key: 'Orientación y convivencia', label: 'Orientación y convivencia' }
  ];

  const GRUPOS = [
    { key: 'Turismo', label: 'Turismo' },
    { key: 'Francés', label: 'Francés' },
    { key: 'Informática', label: 'Informática' }
  ];

  // Resolver calificaciones
  const solvedAreas = AREAS.map(a => ({ ...a, grades: getSubjectMoments(a.key) }));
  const solvedGrupos = GRUPOS.map(g => ({ ...g, grades: getSubjectMoments(g.key) }));

  // Calcular promedios generales cuantitativos
  const getPromedioGeneral = (momentoKey) => {
    let sum = 0;
    let count = 0;

    solvedAreas.forEach(a => {
      if (!a.grades.isQual) {
        const val = a.grades[momentoKey];
        if (val !== '-' && !isNaN(Number(val))) {
          sum += Number(val);
          count++;
        }
      }
    });

    solvedGrupos.forEach(g => {
      if (!g.grades.isQual) {
        const val = g.grades[momentoKey];
        if (val !== '-' && !isNaN(Number(val))) {
          sum += Number(val);
          count++;
        }
      }
    });

    return count > 0 ? (sum / count).toFixed(2) : '-';
  };

  const promedioM1 = getPromedioGeneral('m1');
  const promedioM2 = getPromedioGeneral('m2');
  const promedioM3 = getPromedioGeneral('m3');
  const promedioFin = getPromedioGeneral('fin');

  return (
    <div className="bg-white text-black p-8 font-sans w-full max-w-[800px] mx-auto border border-gray-300 print:break-inside-avoid" style={{ fontSize: '11px', lineHeight: '1.2' }}>

      {/* CABECERA CON TRES COLUMNAS */}
      <div className="grid grid-cols-3 items-center gap-4 border-b-2 border-black pb-4 mb-4">

        {/* LOGO IZQUIERDO: Ministerio */}
        <div className="flex items-center gap-2 text-left">
          <div className="flex flex-col w-3 gap-0.5 shrink-0 select-none">
            <div className="h-4 w-1 bg-[#FFCC00] rounded-tr-sm rounded-br-sm"></div>
            <div className="h-4 w-1 bg-[#00247D] rounded-tr-sm rounded-br-sm relative">
              <div className="absolute top-0.5 left-0.5 w-0.5 h-0.5 bg-white rounded-full scale-50"></div>
              <div className="absolute top-1.5 left-0.5 w-0.5 h-0.5 bg-white rounded-full scale-50"></div>
              <div className="absolute top-2.5 left-0.5 w-0.5 h-0.5 bg-white rounded-full scale-50"></div>
            </div>
            <div className="h-4 w-1 bg-[#CF142B] rounded-tr-sm rounded-br-sm"></div>
          </div>
          <div className="leading-tight select-none" style={{ fontSize: '7px' }}>
            <p className="text-[#000000] font-sans font-bold tracking-tight leading-none mb-0.5">Gobierno Bolivariano<br/>de Venezuela</p>
            <p className="text-gray-500 font-sans tracking-tight leading-none mb-0.5">Ministerio del Poder Popular para la</p>
            <p className="font-sans font-black text-[#004A9E] tracking-tighter leading-none" style={{ fontSize: '9px' }}>EDUCACIÓN</p>
          </div>
        </div>

        {/* TEXTO CENTRAL */}
        <div className="text-center font-bold" style={{ fontSize: '9px' }}>
          <p>República Bolivariana de Venezuela</p>
          <p>Ministerio del Poder Popular para la Educación</p>
          <p>Unidad Educativa Privada "Francisca Elena Burgos Delmoral"</p>
          <p>DEA: PD18291107 Rif: J-506945339</p>
          <p>Dabajuro- Falcón</p>
        </div>

        {/* LOGO DERECHO: Escudo de la Institución */}
        <div className="flex justify-end">
          <img
            src="/Fondo-Nuevo.png"
            alt="Escudo Institucional"
            className="h-16 w-auto object-contain"
            onError={(e) => { e.target.src = '/favicon.svg'; }}
          />
        </div>
      </div>

      {/* TÍTULO PRINCIPAL */}
      <div className="text-center mb-4">
        <h2 className="text-xl font-extrabold text-[#007DFF] tracking-wider uppercase font-serif" style={{ textShadow: '0.5px 0.5px 0px rgba(0,0,0,0.1)' }}>
          Boletín de Calificaciones
        </h2>
      </div>

      {/* TABLA DE METADATOS DEL ESTUDIANTE */}
      <div className="w-full mb-6">
        <table className="w-full border-collapse border border-black font-bold" style={{ fontSize: '10px' }}>
          <tbody>
            <tr>
              <td className="border border-black px-3 py-1.5 w-1/2 text-left">
                <span className="text-gray-600">NOMBRE:</span> <span className="uppercase text-black">{student.full_name || ''}</span>
              </td>
              <td className="border border-black px-3 py-1.5 w-1/2 text-left">
                <span className="text-gray-600">AÑO ESCOLAR:</span> <span className="text-black">{anoEscolar}</span>
              </td>
            </tr>
            <tr>
              <td className="border border-black px-3 py-1.5 text-left">
                <span className="text-gray-600">AÑO:</span> <span className="uppercase text-black">{gradoFormateado}</span>
              </td>
              <td className="border border-black px-3 py-1.5 text-left">
                <span className="text-gray-600">MOMENTO PEDAGÓGICO:</span> <span className="text-black"></span>
              </td>
            </tr>
            <tr>
              <td className="border border-black px-3 py-1.5 text-left">
                <span className="text-gray-600">SECCIÓN:</span> <span className="uppercase text-black">{seccionEstudiante}</span>
              </td>
              <td className="border border-black px-3 py-1.5 text-left">
                <span className="text-gray-600">DOCENTE GUÍA:</span> <span className="text-black">{docenteGuia}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* LÍNEA SEPARADORA AZUL GRUESA */}
      <div className="w-full h-1 bg-[#00247D] mb-6"></div>

      {/* TABLA DE CALIFICACIONES PRINCIPAL */}
      <table className="w-full border-collapse border border-black text-center">
        <thead>
          <tr className="bg-gray-100 font-extrabold text-[10px]">
            <th className="border border-black px-3 py-2 text-left uppercase" style={{ width: '40%' }}>Área de Formación</th>
            <th className="border border-black px-2 py-2 uppercase" style={{ width: '12%' }}>Primer Momento</th>
            <th className="border border-black px-2 py-2 uppercase" style={{ width: '12%' }}>Segundo Momento</th>
            <th className="border border-black px-2 py-2 uppercase" style={{ width: '12%' }}>Tercer Momento</th>
            <th className="border border-black px-2 py-2 uppercase" style={{ width: '12%' }}>Final</th>
            <th className="border border-black px-2 py-2 uppercase" style={{ width: '12%' }}>Revisión</th>
          </tr>
        </thead>
        <tbody className="font-bold text-[10px]">

          {/* RENDERIZAR LAS ÁREAS DE FORMACIÓN NORMALES */}
          {solvedAreas.map((area, idx) => (
            <tr key={idx} className="hover:bg-gray-50/50">
              <td className="border border-black px-3 py-1.5 text-left uppercase">{area.label}</td>
              <td className="border border-black px-2 py-1.5">{area.grades.m1}</td>
              <td className="border border-black px-2 py-1.5">{area.grades.m2}</td>
              <td className="border border-black px-2 py-1.5">{area.grades.m3}</td>
              <td className="border border-black px-2 py-1.5 text-[#004A9E]">{area.grades.fin}</td>
              <td className="border border-black px-2 py-1.5">{area.grades.isQual ? '-' : area.grades.rev}</td>
            </tr>
          ))}

          {/* GRUPO DE CREACIÓN, RECREACIÓN Y PRODUCCIÓN (ESTRUCTURA DE CELDAS REPARADA) */}
          <tr className="hover:bg-gray-50/50">
            <td rowSpan={3} className="border border-black px-3 py-2 text-left uppercase align-middle" style={{ width: '25%' }}>
              Participación en Grupos de Creación, Recreación y Producción
            </td>
            <td className="border border-black px-3 py-1.5 text-left uppercase font-extrabold bg-gray-50/30">Turismo</td>
            <td className="border border-black px-2 py-1.5">{solvedGrupos[0]?.grades?.m1 || '-'}</td>
            <td className="border border-black px-2 py-1.5">{solvedGrupos[0]?.grades?.m2 || '-'}</td>
            <td className="border border-black px-2 py-1.5">{solvedGrupos[0]?.grades?.m3 || '-'}</td>
            <td className="border border-black px-2 py-1.5 text-[#004A9E]">{solvedGrupos[0]?.grades?.fin || '-'}</td>
            <td className="border border-black px-2 py-1.5">-</td>
          </tr>
          <tr className="hover:bg-gray-50/50">
            {/* Fila de Francés: No lleva la primera celda por el rowSpan superior */}
            <td className="border border-black px-3 py-1.5 text-left uppercase font-extrabold bg-gray-50/30">Francés</td>
            <td className="border border-black px-2 py-1.5">{solvedGrupos[1]?.grades?.m1 || '-'}</td>
            <td className="border border-black px-2 py-1.5">{solvedGrupos[1]?.grades?.m2 || '-'}</td>
            <td className="border border-black px-2 py-1.5">{solvedGrupos[1]?.grades?.m3 || '-'}</td>
            <td className="border border-black px-2 py-1.5 text-[#004A9E]">{solvedGrupos[1]?.grades?.fin || '-'}</td>
            <td className="border border-black px-2 py-1.5">-</td>
          </tr>
          <tr className="hover:bg-gray-50/50">
            {/* Fila de Informática: No lleva la primera celda por el rowSpan superior */}
            <td className="border border-black px-3 py-1.5 text-left uppercase font-extrabold bg-gray-50/30">Informática</td>
            <td className="border border-black px-2 py-1.5">{solvedGrupos[2]?.grades?.m1 || '-'}</td>
            <td className="border border-black px-2 py-1.5">{solvedGrupos[2]?.grades?.m2 || '-'}</td>
            <td className="border border-black px-2 py-1.5">{solvedGrupos[2]?.grades?.m3 || '-'}</td>
            <td className="border border-black px-2 py-1.5 text-[#004A9E]">{solvedGrupos[2]?.grades?.fin || '-'}</td>
            <td className="border border-black px-2 py-1.5">-</td>
          </tr>

          {/* REGISTRO PROMEDIO */}
          <tr className="bg-gray-50 font-black text-[10px]">
            <td colSpan="2" className="border border-black px-3 py-2 text-right uppercase">Promedio</td>
            <td className="border border-black px-2 py-2 text-black">{promedioM1}</td>
            <td className="border border-black px-2 py-2 text-black">{promedioM2}</td>
            <td className="border border-black px-2 py-2 text-black">{promedioM3}</td>
            <td className="border border-black px-2 py-2 text-[#004A9E]">{promedioFin}</td>
            <td className="border border-black px-2 py-2 text-black">-</td>
          </tr>
        </tbody>
      </table>

      {/* SECCIÓN RESUMEN DE ASISTENCIA */}
      <div className="text-center font-black mt-4 mb-2 uppercase text-xs tracking-wider">
        Resumen de Asistencia
      </div>

      <table className="w-full border-collapse border border-black text-center mb-6">
        <thead>
          <tr className="bg-gray-100 font-extrabold text-[10px]">
            <th className="border border-black px-3 py-1 text-left uppercase" style={{ width: '40%' }}>Aspecto</th>
            <th className="border border-black px-2 py-1 uppercase" style={{ width: '20%' }}>Primer Momento</th>
            <th className="border border-black px-2 py-1 uppercase" style={{ width: '20%' }}>Segundo Momento</th>
            <th className="border border-black px-2 py-1 uppercase" style={{ width: '20%' }}>Tercer Momento</th>
          </tr>
        </thead>
        <tbody className="font-bold text-[10px]">
          <tr>
            <td className="border border-black px-3 py-1.5 text-left uppercase">Días Hábiles</td>
            <td className="border border-black px-2 py-1.5"></td>
            <td className="border border-black px-2 py-1.5"></td>
            <td className="border border-black px-2 py-1.5"></td>
          </tr>
          <tr>
            <td className="border border-black px-3 py-1.5 text-left uppercase">Inasistencias</td>
            <td className="border border-black px-2 py-1.5"></td>
            <td className="border border-black px-2 py-1.5"></td>
            <td className="border border-black px-2 py-1.5"></td>
          </tr>
          <tr>
            <td colSpan="4" className="border border-black px-3 py-2 text-left">
              <span className="text-gray-500 uppercase block mb-1" style={{ fontSize: '8px' }}>Observaciones generales:</span>
              <span className="text-xs italic uppercase text-gray-800 leading-relaxed font-bold">
                &nbsp;
              </span>
            </td>
          </tr>
        </tbody>
      </table>

      {/* BLOQUE DE FIRMAS Y SELLO OFICIAL */}
      <div className="grid grid-cols-3 gap-4 text-center mt-8 pt-4">
        <div className="border border-black p-4 flex flex-col justify-between h-20 bg-white">
          <p className="text-gray-500 uppercase tracking-tighter" style={{ fontSize: '8px' }}>Director(a)</p>
          <div className="w-full border-t border-dashed border-gray-400 mt-6 pt-1">
            <span style={{ fontSize: '8px' }} className="font-black">&nbsp;</span>
          </div>
        </div>

        <div className="border border-black p-4 flex flex-col justify-center items-center h-20 bg-white relative overflow-hidden select-none">
          <span className="text-gray-300 font-extrabold uppercase tracking-widest text-lg opacity-40 select-none">
            SELLO
          </span>
          <span className="absolute bottom-1 font-black text-gray-400" style={{ fontSize: '6px' }}>U.E.P. F.E.B.D.</span>
        </div>

        <div className="border border-black p-4 flex flex-col justify-between h-20 bg-white">
          <p className="text-gray-500 uppercase tracking-tighter" style={{ fontSize: '8px' }}>Docente Guía</p>
          <div className="w-full border-t border-dashed border-gray-400 mt-6 pt-1">
            <span style={{ fontSize: '8px' }} className="font-black">{docenteGuia || '\u00A0'}</span>
          </div>
        </div>
      </div>

      {/* FOOTER: DIRECCIÓN */}
      <div className="text-center mt-8 pt-4 border-t border-gray-200 text-gray-500 uppercase tracking-wider font-bold" style={{ fontSize: '8px' }}>
        Dirección: Avenida José Enrique Zavala, Sector Soublette, Dabajuro Estado Falcón.
      </div>

    </div>
  );
};

export default BoletinVistaOficial;