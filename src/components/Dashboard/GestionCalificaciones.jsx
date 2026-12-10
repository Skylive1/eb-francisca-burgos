import React, { useState, useEffect, useRef } from 'react';
import { motion as Motion } from 'framer-motion';
import {
  BookOpen, Users, Search, Save, Loader2, ChevronRight,
  ArrowLeft, Award, TrendingUp, CheckCircle2, X, AlertTriangle, Plus,
  Calendar, Lock, Unlock, FileDown, UserCircle, GraduationCap
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import BoletinVistaOficial from './BoletinVistaOficial';

import { LAPSOS, readTerms, saveTerms, saveGrade } from '../../lib/academicTerms.mjs';

const MAP_LAPSO_TO_MOMENTO = {
  '1er Lapso': 'Primer Momento',
  '2do Lapso': 'Segundo Momento',
  '3er Lapso': 'Tercer Momento'
};

const isQualitativeSubject = (subjectName) => {
  if (!subjectName) return false;
  const name = subjectName.toLowerCase();
  return name.includes('orientaci') || name.includes('participaci') || name.includes('grupo') || name.includes('juegos didacticos') || name.includes('turismo');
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

const GestionCalificaciones = ({ rol = 'student', isDarkMode = false }) => {
  const [clases, setClases] = useState([]);
  const [claseActiva, setClaseActiva] = useState(null);
  const [estudiantes, setEstudiantes] = useState([]);
  const [grades, setGrades] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [lapsoActivo, setLapsoActivo] = useState('1er Lapso');
  const [generandoPDF, setGenerandoPDF] = useState(false);

  const [boletinEstudiante, setBoletinEstudiante] = useState(null);
  const [boletinGrades, setBoletinGrades] = useState([]);
  const [loadingBoletin, setLoadingBoletin] = useState(false);

  // ESTADOS PARA ADMINISTRADOR
  const [vistaAdmin, setVistaAdmin] = useState('docentes'); // 'docentes' | 'estudiantes'
  const [profesores, setProfesores] = useState([]);
  const [profesorSeleccionado, setProfesorSeleccionado] = useState(null);
  const [estudiantesAdmin, setEstudiantesAdmin] = useState([]);
  const [estudianteSeleccionado, setEstudianteSeleccionado] = useState(null);
  const [lapsosActivos, setLapsosActivos] = useState(null);
  const [termBusy, setTermBusy] = useState(false);
  const [termError, setTermError] = useState('');
  const original = useRef({});

  const isTeacher = rol === 'profesor' || rol === 'teacher';
  const isAdmin = rol === 'admin';
  const canEditTotal = isAdmin || isTeacher;
  const canEdit = rol === 'admin' || rol === 'profesor' || rol === 'teacher';

  async function fetchSettings() {
    setTermBusy(true);
    setTermError('');
    try {
      setLapsosActivos(await readTerms(supabase));
    } catch {
      setLapsosActivos(null);
      setTermError('No se pudieron consultar los períodos.');
    } finally { setTermBusy(false); }
  }
  useEffect(() => { fetchSettings(); }, []);

  // Cargar datos segun rol
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        if (isAdmin) {
          // 1. Cargamos todos los profesores
          const { data: profs } = await supabase.from('profiles').select('id, full_name, avatar_url').eq('role', 'teacher');
          setProfesores(profs || []);

          // 2. Cargamos todos los estudiantes para la busqueda global admin
          const { data: studs } = await supabase.from('profiles').select('id, full_name, grade, avatar_url').eq('role', 'student').order('full_name');
          setEstudiantesAdmin(studs || []);
        } else if (isTeacher) {
          // PARA EL PROFESOR: Buscamos las clases donde el es el instructor
          const { data: myClasses } = await supabase
            .from('classes')
            .select('*, profiles:instructor_id(full_name)')
            .eq('instructor_id', user.id)
            .order('title');
          setClases(myClasses || []);
        } else {
          // Estudiante logic
          const { data: enrollments } = await supabase
            .from('subject_enrollments').select('class_id').eq('student_id', user.id);
          const ids = enrollments?.map(e => e.class_id) || [];
          if (ids.length > 0) {
            const { data: myClasses } = await supabase
              .from('classes').select('*, profiles:instructor_id(full_name)').in('id', ids).order('title');
            setClases(myClasses || []);
          }
        }
      } catch (err) {
        console.error('Error fetching data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [rol, vistaAdmin]);

  // Cargar materias de un profesor seleccionado (Vista Admin)
  useEffect(() => {
    if (isAdmin && profesorSeleccionado) {
      const fetchTeacherClasses = async () => {
        setLoading(true);
        const { data } = await supabase.from('classes').select('*, profiles:instructor_id(full_name)').eq('instructor_id', profesorSeleccionado.id).order('title');
        setClases(data || []);
        setLoading(false);
      };
      fetchTeacherClasses();
    }
  }, [profesorSeleccionado]);

  // Fetch students and grades when class is selected
  useEffect(() => {
    if (!claseActiva) return;
    let cancelled = false;
    const fetchStudentsAndGrades = async () => {
      setMensaje(null);
      setGrades({});
      setEstudiantes([]);
      original.current = {};
      setLoading(true);
      try {
        const { data: enrollments, error: rosterError } = await supabase
          .from('subject_enrollments').select('student_id, profiles:student_id(id, full_name, id_card, avatar_url)')
          .eq('class_id', claseActiva.id);

        if (cancelled) return;
        if (rosterError) throw rosterError;
        const students = (enrollments || []).map(e => e.profiles).filter(Boolean);


        const studentIds = students.map(s => s.id);
        if (studentIds.length > 0) {
          const { data: all, error: gradeError } = await supabase
            .from('grades').select('*')
            .eq('class_id', claseActiva.id)
            .in('student_id', studentIds);
          if (cancelled) return;
          if (gradeError) throw gradeError;

          const isQual = isQualitativeSubject(claseActiva?.title);

          const map = {};
          studentIds.forEach(sid => {
            map[sid] = {};
            // Cargar Momentos ordinarios
            LAPSOS.forEach(l => {
              const found = all?.find(g => g.student_id === sid && g.term === l);
              let literalValue = found?.partial_scores?.[0] || '';
              if (!literalValue && found?.score !== null && found?.score !== undefined) {
                literalValue = mapNumericToLiteral(found.score);
              }

              map[sid][l] = {
                score: found?.score ?? '',
                partials: isQual
                  ? [literalValue, ...Array(9).fill('')]
                  : (Array.isArray(found?.partial_scores) && found.partial_scores.length > 0
                      ? [...found.partial_scores, ...Array(Math.max(0, 10 - found.partial_scores.length)).fill('')]
                      : Array(10).fill(''))
              };
            });

            // Cargar Revision
            const foundRev = all?.find(g => g.student_id === sid && g.term === 'Revisión');
            map[sid]['Revisión'] = {
              score: foundRev?.score ?? '',
              partials: Array(10).fill('')
            };
          });
          original.current = structuredClone(map);
          setGrades(map);
          setEstudiantes(students);
        }
      } catch (err) {
        if (!cancelled) setMensaje({tipo:'error',texto:'No se pudieron cargar los alumnos y sus notas. Vuelve a abrir la materia.'});
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchStudentsAndGrades();
    return () => { cancelled = true; };
  }, [claseActiva]);

  const handlePartialChange = (studentId, lapso, index, value) => {
    const cleanValue = value.replace(/[^0-9]/g, '').slice(0, 2);
    setGrades(prev => {
      const studentGrades = prev[studentId] || {};
      const lapsoData = studentGrades[lapso] || { score: '', partials: Array(10).fill('') };
      const newPartials = [...lapsoData.partials];
      let finalVal = cleanValue;
      if (cleanValue !== '' && Number(cleanValue) > 20) finalVal = '20';
      newPartials[index] = finalVal;
      const numericPartials = newPartials.filter(v => v !== '' && !isNaN(Number(v))).map(v => Number(v));
      const average = numericPartials.length > 0
        ? (numericPartials.reduce((a, b) => a + b, 0) / numericPartials.length).toFixed(2)
        : '';
      return { ...prev, [studentId]: { ...studentGrades, [lapso]: { score: average, partials: newPartials } } };
    });
  };

  const toggleTerm = async (term) => {
    if (!isAdmin || !lapsosActivos || termBusy) return;
    setTermBusy(true);
    setTermError('');
    try {
      setLapsosActivos(await saveTerms(supabase,lapsosActivos,term));
    } catch {
      setLapsosActivos(null);
      setTermError('No se confirmó el cambio. Comprueba los permisos o si otra persona modificó los períodos.');
    } finally { setTermBusy(false); }
  };

  const descargarPDF = async (studentName) => {
    const element = document.getElementById('student-dossier-report');
    if (!element) return;
    setGenerandoPDF(true);
    try {
      const canvas = await html2canvas(element, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
      pdf.save(`Expediente_${studentName.replace(/ /g, '_')}.pdf`);
    } catch (err) {
      console.error('Error PDF:', err);
    } finally {
      setGenerandoPDF(false);
    }
  };

  const abrirBoletinEstudiante = async (student) => {
    setLoadingBoletin(true);
    setBoletinEstudiante(student);
    try {
      const { data: gradesData } = await supabase
        .from('grades')
        .select('*')
        .eq('student_id', student.id);
      setBoletinGrades(gradesData || []);
    } catch (error) {
      console.error("Error al obtener calificaciones del boletín:", error);
    } finally {
      setLoadingBoletin(false);
    }
  };

  const descargarPDFBoletinModal = async () => {
    const element = document.getElementById('boletin-preview-modal-content');
    if (!element) return;
    setGenerandoPDF(true);
    try {
      const canvas = await html2canvas(element, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
      pdf.save(`Boletin_${boletinEstudiante?.full_name?.replace(/ /g, '_') || 'Estudiante'}.pdf`);
    } catch (err) {
      console.error('Error PDF Boletín Modal:', err);
    } finally {
      setGenerandoPDF(false);
    }
  };

  const descargarPDFClase = async () => {
    const element = document.getElementById('tabla-calificaciones-reporte');
    if (!element) return;
    setGenerandoPDF(true);
    try {
      const canvas = await html2canvas(element, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('l', 'mm', 'a4');
      const imgWidth = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
      pdf.save(`Calificaciones_${claseActiva.title.replace(/ /g, '_')}.pdf`);
    } catch (err) {
      console.error('Error PDF clase:', err);
    } finally {
      setGenerandoPDF(false);
    }
  };

  const handleSave = async () => {
    if (!claseActiva) return;
    if (!isAdmin && !lapsosActivos?.[lapsoActivo]) {
      setMensaje({ tipo: 'error', texto: 'Período cerrado por el administrador.' });
      return;
    }
    setSaving(true);
    setMensaje(null);
    let confirmed = 0;
    try {
      const isQual = isQualitativeSubject(claseActiva.title);
      const upserts = [];
      Object.entries(grades).forEach(([studentId, lapsos]) => {
        Object.entries(lapsos).forEach(([term, gData]) => {
          if (JSON.stringify(gData) === JSON.stringify(original.current[studentId]?.[term])) return;
          if (!isAdmin && term !== 'Revisión' && !lapsosActivos?.[term]) {
            throw new Error('Hay cambios en un período cerrado.');
          }
          if (gData) {
            let finalScore = null;
            if (term === 'Revisión') {
              finalScore = gData.score === '' ? null : Number(gData.score);
            } else if (isQual) {
              const literal = gData.partials[0];
              finalScore = mapLiteralToNumeric(literal);
            } else {
              finalScore = gData.score === '' ? null : Number(gData.score);
            }

            upserts.push({
              student_id: studentId,
              class_id: claseActiva.id,
              subject: claseActiva.title,
              term,
              score: finalScore,
              partial_scores: term === 'Revisión' ? [] : (gData.partials || []),
              teacher_id: claseActiva.instructor_id || claseActiva.professor_id
            });
          }
        });
      });

      for (const item of upserts) {
        await saveGrade(supabase,item);
        original.current[item.student_id][item.term] = structuredClone(grades[item.student_id][item.term]);
        confirmed++;
      }
      setMensaje({ tipo:'success', texto:confirmed ? 'Notas guardadas y confirmadas.' : 'No hay cambios pendientes.' });
    } catch (err) {
      setMensaje({ tipo:'error', texto:'Registros confirmados en este intento: ' + confirmed + '. ' + (err.message || 'No se completó el guardado.') });
      if (!isAdmin) await fetchSettings();
    } finally {
      setSaving(false);
    }
  };

  const getPromedio = (studentId) => {
    const g = grades[studentId];
    if (!g) return '-';

    const isQual = isQualitativeSubject(claseActiva?.title);

    if (isQual) {
      const letters = LAPSOS.map(l => g[l]?.partials?.[0]).filter(v => v === 'A' || v === 'B' || v === 'C' || v === 'D' || v === 'E');
      if (letters.length === 0) return '-';
      const sum = letters.reduce((acc, lit) => acc + mapLiteralToNumeric(lit), 0);
      return mapNumericToLiteral(sum / letters.length);
    } else {
      const vals = LAPSOS.map(l => g[l]?.score).filter(v => v !== '' && v !== null);
      if (vals.length === 0) return '-';
      const avg = vals.reduce((a, b) => a + Number(b), 0) / vals.length;
      // FINAL siempre muestra el promedio ordinario de los 3 momentos
      // REVISIÓN se muestra en su propia columna por separado
      return avg.toFixed(2);
    }
  };

  const getColorNota = (nota) => {
    if (!nota || nota === '-') return '';
    if (['A', 'B'].includes(nota)) return 'text-emerald-600';
    if (nota === 'C') return 'text-amber-500';
    if (['D', 'E'].includes(nota)) return 'text-red-600';

    const n = Number(nota);
    if (n >= 18) return 'text-emerald-600';
    if (n >= 10) return 'text-amber-600';
    return 'text-red-600';
  };

  const dk = isDarkMode;
  const isTermLocked = saving || (!isAdmin && (termBusy || !lapsosActivos?.[lapsoActivo]));
  const termStatus = termError && <p role="alert" className="p-3 text-red-700">{termError} <button type="button" className="underline" disabled={termBusy} onClick={fetchSettings}>Volver a consultar</button></p>;

  // VISTA ADMIN PRINCIPAL
  if (isAdmin && !claseActiva && !estudianteSeleccionado) {
    return (
      <div className="space-y-8 pb-20 animate-fade-in">
        {/* HEADER BANNER */}
        <div className={`flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b gap-4 ${dk ? 'border-white/5' : 'border-gray-200'}`}>
          <div className="shared-module-title">
            <span className={`text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-full border ${dk ? 'bg-vinotinto-900/30 text-gold border-vinotinto-700/30' : 'bg-vinotinto-50 text-vinotinto-800 border-vinotinto-100'}`}>
              Evaluación & Boletines
            </span>
            <h2 className={`text-3xl font-display font-black tracking-tight uppercase italic mt-1 ${dk ? 'text-white' : 'text-slate-900'}`}>
              Control de Calificaciones Académicas
            </h2>
          </div>
        </div>

        {termStatus}
        {/* PANEL DE CONTROL DE LAPSOS */}
        <div className={`p-6 rounded-[2.2rem] border shadow-xl transition-all ${dk ? 'bg-[#0d0e12] border-white/10' : 'bg-white border-slate-100'}`}>
          <div className="flex flex-col lg:flex-row justify-between items-center gap-6">
            <div>
              <h3 className={`text-xl font-display font-black uppercase italic tracking-tight ${dk ? 'text-white' : 'text-slate-900'}`}>
                Períodos de Carga Docente
              </h3>
              <p className="text-gray-400 font-bold uppercase tracking-wider mt-1 text-[10px]">Habilita o inhabilita la edición de notas por momentos</p>
            </div>

            <div className="flex flex-wrap justify-center gap-4">
              <p className="w-full text-center lg:text-right text-[10px] font-black uppercase text-gray-400 mb-2 tracking-widest">Activar Momentos para Profesores:</p>
              {LAPSOS.map(l => (
                <button
                  key={l}
                  disabled={!lapsosActivos || termBusy}
                  aria-pressed={lapsosActivos?.[l]}
                  onClick={() => toggleTerm(l)}
                  className={`
                    flex items-center gap-3 px-8 py-4 rounded-2xl border-2 transition-all shadow-lg
                    ${lapsosActivos?.[l]
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-600 shadow-emerald-100 hover:scale-105'
                      : 'bg-red-50 border-red-200 text-red-600 opacity-50 hover:opacity-100'}
                  `}
                >
                  {lapsosActivos?.[l] ? <Unlock size={18} className="animate-pulse" /> : <Lock size={18} />}
                  <span className="text-xs font-black uppercase tracking-widest">{MAP_LAPSO_TO_MOMENTO[l] || l}</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${lapsosActivos?.[l] ? 'bg-emerald-200' : 'bg-red-200'}`}>
                    {termBusy ? 'CONSULTANDO' : !lapsosActivos ? 'SIN CONFIRMAR' : lapsosActivos[l] ? 'ABIERTO' : 'CERRADO'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* SELECTOR DE VISTA */}
        <div className="flex p-2 rounded-[2rem] bg-gray-100 w-fit mx-auto shadow-inner">
          <button
            onClick={() => setVistaAdmin('docentes')}
            className={`flex items-center gap-3 px-10 py-4 rounded-2xl text-xs font-black uppercase transition-all ${vistaAdmin === 'docentes' ? 'bg-vinotinto-800 text-white shadow-xl' : 'text-gray-400 hover:text-vinotinto-600'}`}
          >
            <Users size={16} /> Auditoría Docente
          </button>
          <button
            onClick={() => setVistaAdmin('estudiantes')}
            className={`flex items-center gap-3 px-10 py-4 rounded-2xl text-xs font-black uppercase transition-all ${vistaAdmin === 'estudiantes' ? 'bg-vinotinto-800 text-white shadow-xl' : 'text-gray-400 hover:text-vinotinto-600'}`}
          >
            <GraduationCap size={16} /> Expediente Alumnos
          </button>
        </div>

        {/* CONTENIDO SEGUN VISTA */}
        {vistaAdmin === 'docentes' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {profesores.map((prof, i) => (
              <Motion.div
                key={prof.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className={`p-8 rounded-[3rem] border-2 shadow-xl transition-all ${dk ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100 hover:border-vinotinto-800/20 hover:shadow-2xl'}`}
              >
                <div className="flex items-center gap-5 mb-8">
                  {prof.avatar_url ? (
                    <img src={prof.avatar_url} alt="docente" className="w-16 h-16 rounded-2xl object-cover shadow-lg border-2 border-vinotinto-100" />
                  ) : (
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-inner ${dk ? 'bg-slate-800 text-vinotinto-400' : 'bg-vinotinto-50 text-vinotinto-800'}`}>
                      <UserCircle size={32} />
                    </div>
                  )}
                  <div>
                    <h3 className={`text-xl font-black uppercase italic tracking-tighter leading-none ${dk ? 'text-white' : 'text-gray-900'}`}>
                      {prof.full_name}
                    </h3>
                    <p className={`text-[10px] font-bold uppercase tracking-widest mt-2 ${dk ? 'text-vinotinto-400' : 'text-gray-400'}`}>
                      Personal Docente
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <p className="text-[9px] font-black uppercase text-gray-300 tracking-[0.2em] mb-4">Materias Asignadas:</p>
                  <button
                    onClick={() => setProfesorSeleccionado(profesorSeleccionado?.id === prof.id ? null : prof)}
                    className={`w-full py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all ${profesorSeleccionado?.id === prof.id ? 'bg-vinotinto-800 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
                  >
                    {profesorSeleccionado?.id === prof.id ? 'Ocultar Materias' : 'Gestionar Materias'}
                  </button>

                  {profesorSeleccionado?.id === prof.id && (
                    <Motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-4 space-y-2 overflow-hidden">
                      {clases.length > 0 ? clases.map(c => (
                        <button
                          key={c.id}
                          onClick={() => setClaseActiva(c)}
                          className="w-full group flex items-center justify-between p-4 rounded-xl border-2 border-dashed border-gray-200 text-left hover:bg-vinotinto-50/20 hover:border-vinotinto-800 transition-all"
                        >
                          <span className="text-sm font-black text-gray-700 uppercase italic">{c.title}</span>
                          <ChevronRight size={16} className="text-gray-300 group-hover:text-vinotinto-800 group-hover:translate-x-1 transition-all" />
                        </button>
                      )) : (
                        <p className="text-[9px] text-center font-black uppercase text-gray-400 py-4 italic">No se encontraron materias</p>
                      )}
                    </Motion.div>
                  )}
                </div>
              </Motion.div>
            ))}
          </div>
        ) : (
          <div className="space-y-8">
            <div className="max-w-2xl mx-auto flex items-center gap-4 px-8 py-5 rounded-3xl bg-white border-2 border-gray-100 shadow-xl focus-within:border-vinotinto-800 transition-all">
              <Search className="text-gray-400" />
              <input
                placeholder="BUSCAR ESTUDIANTE POR NOMBRE..."
                className="bg-transparent border-none outline-none w-full font-black uppercase italic tracking-tighter text-lg"
                onChange={e => setBusqueda(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {estudiantesAdmin.filter(e => e.full_name.toLowerCase().includes(busqueda.toLowerCase())).map(est => (
                <button
                  key={est.id}
                  onClick={() => setEstudianteSeleccionado(est)}
                  className="group p-8 rounded-[3rem] bg-white border-2 border-gray-100 shadow-lg hover:shadow-2xl hover:border-vinotinto-800/20 transition-all text-center relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-24 h-24 bg-vinotinto-50 rounded-full -mr-12 -mt-12 group-hover:scale-150 transition-transform"></div>
                  {est.avatar_url ? (
                    <img src={est.avatar_url} alt="alumno" className="w-24 h-24 mx-auto rounded-[2.5rem] object-cover mb-6 shadow-xl border-4 border-white group-hover:rotate-6 transition-transform" />
                  ) : (
                    <div className="w-24 h-24 mx-auto rounded-[2.5rem] bg-vinotinto-50 flex items-center justify-center text-vinotinto-800 font-black text-4xl mb-6 shadow-inner group-hover:rotate-6 transition-transform">
                      {est.full_name[0]}
                    </div>
                  )}
                  <h4 className="font-black text-xl text-gray-900 uppercase italic leading-none tracking-tighter group-hover:text-vinotinto-800 transition-colors">{est.full_name}</h4>
                  <p className="text-[10px] font-bold text-gray-400 uppercase mt-3 tracking-widest">{est.grade || 'Grado Pendiente'}</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // VISTA EXPEDIENTE ADMIN
  if (isAdmin && estudianteSeleccionado) {
    return (
      <div className="space-y-8 pb-20">
        <div className="flex justify-between items-center bg-white p-6 rounded-[2.5rem] shadow-xl border border-gray-100">
          <button onClick={() => setEstudianteSeleccionado(null)} className="flex items-center gap-2 px-6 py-3 bg-gray-100 rounded-2xl text-gray-600 font-black uppercase text-[10px]"><ArrowLeft size={16} /> Volver</button>
          <button onClick={() => descargarPDF(estudianteSeleccionado.full_name)} disabled={generandoPDF} className="flex items-center gap-3 px-8 py-4 bg-emerald-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest">{generandoPDF ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown size={18} />} Descargar PDF</button>
        </div>
        <div id="student-dossier-report" className="bg-white rounded-[3.5rem] border-2 border-gray-100 shadow-2xl p-4 md:p-8 overflow-x-auto flex justify-center">
          <StudentGradesList studentId={estudianteSeleccionado.id} student={estudianteSeleccionado} />
        </div>
      </div>
    );
  }

  // VISTA CARGA (PROFESOR / ADMIN MONITOREO)
  if (claseActiva) {
    const isQual = isQualitativeSubject(claseActiva.title);
    return (
      <>
        <div className="space-y-4 pb-20 animate-fade-in">
        <div className={`p-6 rounded-[2.5rem] border-2 shadow-2xl transition-all ${dk ? 'bg-slate-900/80 border-slate-700 backdrop-blur-xl' : 'bg-white border-vinotinto-800/10 shadow-vinotinto-800/5'}`}>
          <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-6">
              <button
                disabled={saving}
                onClick={() => { setClaseActiva(null); setEstudiantes([]); setGrades({}); }}
                className={`p-3 rounded-2xl transition-all active:scale-90 ${dk ? 'bg-slate-800 text-slate-400 hover:text-white' : 'bg-slate-100 text-slate-500 hover:bg-vinotinto-800 hover:text-white'}`}
              >
                <ArrowLeft size={22} />
              </button>
              <div>
                <h2 className={`text-3xl font-black uppercase italic tracking-tighter leading-none ${dk ? 'text-white' : 'text-vinotinto-800'}`}>
                  {claseActiva.title}
                </h2>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.3em] mt-2 flex items-center gap-2">
                  <Users size={14} /> Panel Académico • {estudiantes.length} Estudiantes
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-4">
              <div className={`flex p-1.5 rounded-2xl border-2 ${dk ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-gray-100'}`}>
                {LAPSOS.map(l => (
                  <button
                    key={l}
                    onClick={() => setLapsoActivo(l)}
                    className={`px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${lapsoActivo === l ? 'bg-vinotinto-800 text-white shadow-xl' : 'text-gray-400 hover:text-vinotinto-600'}`}
                  >
                    {MAP_LAPSO_TO_MOMENTO[l] || l}
                  </button>
                ))}
              </div>

              {isAdmin && (
                <button
                  onClick={descargarPDFClase}
                  disabled={generandoPDF}
                  className="px-8 py-4 bg-emerald-600 text-white rounded-2xl text-[11px] font-black uppercase tracking-widest shadow-lg hover:scale-105 active:scale-95 transition-all flex items-center gap-3"
                >
                  {generandoPDF ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileDown size={18} />}
                  Exportar PDF
                </button>
              )}

              {canEditTotal && (
                <button
                  onClick={handleSave}
                  disabled={saving || (isTermLocked && !isAdmin)}
                  className={`
                    flex items-center gap-3 px-8 py-4 rounded-2xl font-black uppercase text-[11px] tracking-widest transition-all shadow-xl hover:scale-105 active:scale-95
                    ${(isTermLocked && !isAdmin)
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed border-2 border-dashed'
                      : 'bg-vinotinto-800 hover:bg-vinotinto-900 text-white'}
                  `}
                >
                  {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save size={18} />}
                  {saving ? 'Guardando...' : 'Guardar Notas'}
                </button>
              )}
            </div>
          </div>
        </div>

        {termStatus}
        {mensaje && (
          <div role="status" className={`p-5 rounded-2xl font-black uppercase text-xs tracking-widest text-center shadow-lg ${mensaje.tipo === 'success' ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-red-50 text-red-600 border border-red-200'}`}>
            {mensaje.texto}
          </div>
        )}

        <div id="tabla-calificaciones-reporte" className={`rounded-[3rem] border-2 shadow-2xl overflow-hidden transition-all ${dk ? 'bg-slate-900 border-slate-800' : 'bg-white border-vinotinto-800/10'}`}>
          {/* MEMBRETE SOLO PARA EL PDF (OCULTO EN LA WEB) */}
          <div className="hidden print:block p-10 border-b-4 border-vinotinto-800 mb-8 bg-white">
            <div className="flex items-center gap-8">
              <img src="/Fondo-Nuevo.png" alt="logo" className="w-20 h-20 object-contain" />
              <div>
                <h1 className="text-2xl font-black text-vinotinto-800 uppercase italic">U.E.P. Francisca Elena Burgos Delmoral</h1>
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Reporte de Calificaciones Académicas</p>
                <div className="flex gap-6 mt-4">
                  <p className="text-[10px] font-black uppercase">Materia: <span className="text-gray-900">{claseActiva.title}</span></p>
                  <p className="text-[10px] font-black uppercase">Profesor: <span className="text-gray-900">{claseActiva.profiles?.full_name}</span></p>
                  <p className="text-[10px] font-black uppercase">Fecha: <span className="text-gray-900">{new Date().toLocaleDateString()}</span></p>
                </div>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={dk ? 'bg-slate-800' : 'bg-vinotinto-800'}>
                  <th className="px-10 py-6 text-xs font-black uppercase tracking-widest text-white border-r border-white/10">Estudiante</th>
                  {LAPSOS.map(l => (
                    <th key={l} className="px-8 py-6 text-xs font-black uppercase tracking-widest text-center text-white border-r border-white/10">{MAP_LAPSO_TO_MOMENTO[l] || l}</th>
                  ))}
                  <th className="px-10 py-6 text-xs font-black uppercase tracking-widest text-center text-white border-r border-white/10">Final</th>
                  <th className="px-8 py-6 text-xs font-black uppercase tracking-widest text-center text-white border-r border-white/10">Revisión</th>
                  <th className="px-6 py-6 text-xs font-black uppercase tracking-widest text-center text-white">Boletín</th>
                </tr>
              </thead>
              <tbody className={`divide-y-2 ${dk ? 'divide-slate-800' : 'divide-slate-100'}`}>
                {estudiantes.filter(e => e.full_name?.toLowerCase().includes(busqueda.toLowerCase())).map((est) => {
                  const prom = getPromedio(est.id);
                  const promNum = !isQual && prom !== '-' ? Number(prom) : null;
                  const isRepro = promNum !== null && promNum < 10;
                  const revScore = grades[est.id]?.['Revi\u00f3n']?.score || grades[est.id]?.['Revisi\u00f3n']?.score;
                  const revNum = revScore !== '' && revScore !== null && revScore !== undefined ? Number(revScore) : null;
                  const recovered = isRepro && revNum !== null && revNum >= 10;
                  return (
                    <tr key={est.id} className={`group transition-colors ${
                      isRepro && !recovered
                        ? (dk ? 'bg-red-900/10 hover:bg-red-900/20' : 'hover:bg-red-50/30')
                        : (dk ? 'hover:bg-white/5' : 'hover:bg-vinotinto-50/15')
                    }`}>
                      {/* NOMBRE DEL ESTUDIANTE */}
                      <td className="px-8 py-6 border-r-2 border-gray-100/50">
                        <div className="flex items-center gap-4">
                           {est.avatar_url ? (
                             <img src={est.avatar_url} alt="perfil" className="w-14 h-14 rounded-2xl object-cover shadow-lg border-2 border-vinotinto-100" />
                           ) : (
                             <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-lg shadow-lg ${dk ? 'bg-slate-800 text-vinotinto-400' : 'bg-vinotinto-50 text-vinotinto-800 border-2 border-vinotinto-100'}`}>
                               {est.full_name[0]}
                             </div>
                           )}
                           <div>
                             <h4 className={`text-lg font-black uppercase italic tracking-tighter leading-none ${dk ? 'text-white' : 'text-gray-900'}`}>
                               {est.full_name}
                             </h4>
                             <p className="text-xs font-black text-vinotinto-600 uppercase mt-2 tracking-tight">C.I: {est.id_card || 'V-XXXXXXXX'}</p>
                           </div>
                        </div>
                      </td>

                      {/* COLUMNAS DE LAPSOS */}
                      {LAPSOS.map(l => (
                        <td key={l} className={`px-4 py-6 text-center border-r-2 border-gray-100/50 ${lapsoActivo === l ? (dk ? 'bg-white/5' : 'bg-vinotinto-50/5') : ''}`}>
                          <div className="flex flex-col items-center gap-3">
                            <span className={`text-3xl font-black italic tracking-tighter ${getColorNota(isQual ? grades[est.id]?.[l]?.partials?.[0] : grades[est.id]?.[l]?.score)}`}>
                              {isQual ? (grades[est.id]?.[l]?.partials?.[0] || '-') : (grades[est.id]?.[l]?.score || '00')}
                            </span>

                            {/* SELECT CUALITATIVO O ENTRADAS DE NOTAS PARCIALES */}
                            {isQual ? (
                              <select
                                value={grades[est.id]?.[l]?.partials?.[0] || ''}
                                disabled={isTermLocked || lapsoActivo !== l}
                                onChange={e => {
                                  const literal = e.target.value;
                                  setGrades(prev => {
                                    const studentGrades = prev[est.id] || {};
                                    const lapsoData = studentGrades[l] || { score: '', partials: Array(10).fill('') };
                                    const newPartials = [...lapsoData.partials];
                                    newPartials[0] = literal;
                                    const scoreNum = mapLiteralToNumeric(literal);
                                    return {
                                      ...prev,
                                      [est.id]: {
                                        ...studentGrades,
                                        [l]: { score: scoreNum !== null ? String(scoreNum) : '', partials: newPartials }
                                      }
                                    };
                                  });
                                }}
                                className={`
                                  px-4 py-2.5 text-xs font-black rounded-xl border-2 transition-all w-32 text-center
                                  ${(isTermLocked || lapsoActivo !== l)
                                    ? 'bg-gray-100 text-gray-400 border-gray-200'
                                    : 'bg-white border-gray-200 text-gray-800 focus:border-vinotinto-800 focus:ring-4 focus:ring-vinotinto-800/10'}
                                `}
                              >
                                <option value="">- SELECCIONE -</option>
                                <option value="A">A (Excelente)</option>
                                <option value="B">B (Muy Bueno)</option>
                                <option value="C">C (Bueno)</option>
                                <option value="D">D (Regular)</option>
                                <option value="E">E (Deficiente)</option>
                              </select>
                            ) : (
                              <div className="flex gap-1 p-2 bg-gray-50 rounded-xl border-2 border-gray-100">
                                {Array.from({ length: 10 }).map((_, idx) => (
                                  <input
                                    key={idx}
                                    maxLength={2}
                                    value={grades[est.id]?.[l]?.partials?.[idx] || ''}
                                    disabled={isTermLocked || lapsoActivo !== l}
                                    onChange={e => handlePartialChange(est.id, l, idx, e.target.value)}
                                    className={`
                                      w-10 h-10 text-xs text-center font-black rounded-lg border-2 transition-all
                                      ${(isTermLocked || lapsoActivo !== l)
                                        ? 'bg-gray-100 text-gray-300 border-gray-50'
                                        : 'bg-white border-gray-200 text-gray-800 focus:border-vinotinto-800 focus:ring-4 focus:ring-vinotinto-800/10'}
                                    `}
                                    placeholder="-"
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        </td>
                      ))}

                      {/* PROMEDIO FINAL */}
                      <td className={`px-10 py-8 text-center transition-all border-r-2 border-gray-100/50 ${
                        isQual
                          ? (dk ? 'bg-vinotinto-900/20 text-white' : 'bg-vinotinto-800 text-white')
                          : isRepro
                            ? (dk ? 'bg-red-900/30 text-red-300' : 'bg-red-600 text-white')
                            : (dk ? 'bg-emerald-900/20 text-emerald-300' : 'bg-emerald-600 text-white')
                      }`}>
                        <div className="flex flex-col items-center">
                          <span className={`text-4xl font-black italic tracking-tighter drop-shadow-md`}>{prom}</span>
                          <span className="text-[8px] font-bold uppercase opacity-60 mt-1 tracking-widest">
                            {isQual ? 'Final' : isRepro ? 'Reprobado' : 'Aprobado'}
                          </span>
                        </div>
                      </td>

                      {/* COLUMNA REVISION */}
                      <td className="px-4 py-6 text-center border-r-2 border-gray-100/50">
                        <div className="flex flex-col items-center gap-3">
                          {isQual ? (
                            <span className="text-gray-400 font-bold text-lg">-</span>
                          ) : (
                            <>
                              <input
                                maxLength={2}
                                value={grades[est.id]?.['Revisi\u00f3n']?.score || ''}
                                disabled={isTermLocked || (!isRepro && !grades[est.id]?.['Revisi\u00f3n']?.score)}
                                onChange={e => {
                                  const val = e.target.value.replace(/[^0-9]/g, '').slice(0, 2);
                                  let finalVal = val;
                                  if (val !== '' && Number(val) > 20) finalVal = '20';
                                  setGrades(prev => {
                                    const studentGrades = prev[est.id] || {};
                                    const revData = studentGrades['Revisi\u00f3n'] || { score: '', partials: Array(10).fill('') };
                                    return {
                                      ...prev,
                                      [est.id]: {
                                        ...studentGrades,
                                        'Revisi\u00f3n': { ...revData, score: finalVal }
                                      }
                                    };
                                  });
                                }}
                                className={`
                                  w-16 h-12 text-md text-center font-black rounded-xl border-2 transition-all
                                  ${(!isRepro && !grades[est.id]?.['Revisi\u00f3n']?.score)
                                    ? 'bg-gray-100 text-gray-300 border-gray-50 cursor-not-allowed'
                                    : recovered
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800 focus:border-emerald-500'
                                      : 'bg-white border-red-200 text-red-800 focus:border-vinotinto-800 focus:ring-4 focus:ring-vinotinto-800/10'}
                                `}
                                placeholder="-"
                              />
                              {isRepro && !grades[est.id]?.['Revisi\u00f3n']?.score && (
                                <span className="text-[8px] font-black text-red-400 uppercase tracking-widest">Pendiente</span>
                              )}
                            </>
                          )}
                        </div>
                      </td>

                      {/* COLUMNA BOLETÍN */}
                      <td className="px-4 py-6 text-center">
                        <button
                          type="button"
                          onClick={() => abrirBoletinEstudiante(est)}
                          className="flex items-center justify-center gap-2 mx-auto px-4 py-2.5 bg-vinotinto-800 hover:bg-vinotinto-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-md"
                        >
                          <FileDown size={14} />
                          Ver Boletín
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* MODAL PREVIEW BOLETÍN */}
      {boletinEstudiante && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div className={`relative w-full max-w-[880px] rounded-[2.5rem] border-2 shadow-2xl p-6 md:p-8 flex flex-col max-h-[90vh] ${dk ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-gray-100 text-gray-900'}`}>

            {/* Modal Header */}
            <div className="flex justify-between items-center pb-4 border-b border-gray-200/50 mb-6">
              <div>
                <h3 className="text-xl font-black uppercase italic leading-none text-vinotinto-800">Vista Oficial de Boletín</h3>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Revisión y descarga de boletín en alta fidelidad</p>
              </div>
              <button
                type="button"
                onClick={() => setBoletinEstudiante(null)}
                className={`p-2 rounded-xl transition-all active:scale-95 ${dk ? 'bg-slate-800 text-slate-400 hover:text-white' : 'bg-gray-100 text-gray-505 hover:bg-red-50 hover:text-red-600'}`}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Content - Scrollable wrapper for A4 content */}
            <div className="flex-1 overflow-y-auto pr-2 mb-6">
              {loadingBoletin ? (
                <div className="py-20 text-center font-black uppercase text-gray-450 text-[10px] tracking-[0.3em] flex items-center justify-center gap-3">
                  <Loader2 className="animate-spin text-vinotinto-800" />
                  Generando boletín...
                </div>
              ) : (
                <div className="bg-white rounded-3xl p-4 border border-gray-200 shadow-inner flex justify-center overflow-x-auto">
                  <div id="boletin-preview-modal-content" className="bg-white">
                    <BoletinVistaOficial student={boletinEstudiante} grades={boletinGrades} />
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer / Actions */}
            <div className="flex justify-end gap-4 pt-4 border-t border-gray-200/50">
              <button
                type="button"
                onClick={() => setBoletinEstudiante(null)}
                className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest border-2 transition-all ${dk ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-gray-200 hover:bg-gray-50 text-gray-500'}`}
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={descargarPDFBoletinModal}
                disabled={loadingBoletin || generandoPDF}
                className="flex items-center gap-3 px-8 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl hover:scale-105 active:scale-95 transition-all"
              >
                {generandoPDF ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown size={16} />}
                Descargar PDF
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}

  // VISTA POR DEFECTO PARA PROFESORES (LISTADO DE MATERIAS)
  if (isTeacher && !claseActiva) {
    return (
      <div className="space-y-8 pb-20">
        <div className={`teacher-grade-intro p-10 rounded-[3rem] border-2 shadow-2xl transition-all ${dk ? 'bg-slate-900 border-slate-700' : 'bg-white border-vinotinto-800/10 shadow-vinotinto-800/5'}`}>
           <h2 className={`text-4xl font-black uppercase italic tracking-tighter leading-none ${dk ? 'text-white' : 'text-vinotinto-800'}`}>Mis Calificaciones</h2>
           <p className="text-gray-400 font-bold uppercase tracking-[0.2em] mt-3 text-xs">Gestión académica institucional.</p>
        </div>

        {loading ? (
          <div className="py-20 text-center"><Loader2 className="w-12 h-12 animate-spin mx-auto text-vinotinto-800" /></div>
        ) : clases.length === 0 ? (
          <div className="py-24 text-center bg-white rounded-[3rem] border-4 border-dashed border-gray-100"><p className="text-gray-300 font-black uppercase text-lg tracking-widest">No tienes materias asignadas</p></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {clases.map((clase, i) => (
              <Motion.div
                key={clase.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className={`p-10 rounded-[3.5rem] border-2 shadow-xl hover:shadow-2xl transition-all cursor-pointer group relative overflow-hidden ${dk ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'}`}
                onClick={() => setClaseActiva(clase)}
              >
                 <div className="w-16 h-16 bg-vinotinto-800 text-white rounded-3xl flex items-center justify-center mb-8 shadow-lg group-hover:rotate-6 transition-transform"><BookOpen size={28} /></div>
                 <h3 className="text-2xl font-black uppercase italic text-gray-900 leading-tight mb-3 group-hover:text-vinotinto-800 transition-colors">{clase.title}</h3>
                 <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-10">{[clase.grade || clase.grade_level, clase.section].filter(Boolean).join(' · ') || 'Materia académica'}</p>

                 <div className="flex justify-between items-center pt-8 border-t-2 border-gray-50">
                    <span className="flex items-center gap-3 text-xs font-black text-vinotinto-800 uppercase tracking-tighter"><Users size={16}/> Ver Estudiantes</span>
                    <ChevronRight size={20} className="text-gray-300 group-hover:translate-x-1 transition-transform" />
                 </div>
              </Motion.div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="py-20 text-center text-gray-400 font-black uppercase tracking-widest italic">
       Cargando sistema académico...
    </div>
  );
};

const StudentGradesList = ({ studentId, student }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const fetch = async () => {
      if (!studentId) return;
      const { data } = await supabase.from('grades').select('*').eq('student_id', studentId);
      setData(data || []);
      setLoading(false);
    };
    fetch();
  }, [studentId]);

  if (loading) return <div className="text-center py-10"><Loader2 className="animate-spin mx-auto text-vinotinto-800" /></div>;

  return (
    <div className="bg-white w-full flex justify-center">
      <BoletinVistaOficial student={student || { id: studentId }} grades={data} />
    </div>
  );
};

export default GestionCalificaciones;
