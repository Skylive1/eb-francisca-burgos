import React, { useState, useEffect, useRef } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../../lib/supabaseClient';
import { registrarAccesoMateria } from '../../lib/trackingService';
import { 
  FileText, Video, Link, Type, Play, DownloadCloud, 
  ClipboardCheck, HelpCircle, Calendar, Clock, ChevronDown, ChevronRight,
  User, BookOpen, CheckCircle2, Award, AlertTriangle, MessageSquare,
  ChevronsDownUp, ChevronsUpDown, Layers
} from 'lucide-react';
import ModalVistaContenido from '../Profesor/ModalVistaContenido';

const tipoConfig = {
  texto: {
    icon: <Type size={20} />,
    label: 'Lectura',
    plural: 'Lecturas',
    isEvaluable: false,
    bar: 'bg-amber-500',
    iconBg: 'bg-amber-500/15',
    iconColor: 'text-amber-600 dark:text-amber-400',
    badgeLight: 'bg-amber-100 text-amber-800 border-amber-200',
    badgeDark: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    cardLight: 'bg-white border-amber-200/80 hover:border-amber-300',
    cardDark: 'bg-slate-900 border-amber-500/25 hover:border-amber-500/50',
    headerTintLight: 'bg-amber-50/50',
    headerTintDark: 'bg-amber-500/5',
  },
  guia: {
    icon: <FileText size={20} />,
    label: 'Archivo / Guía',
    plural: 'Archivos',
    isEvaluable: false,
    bar: 'bg-emerald-500',
    iconBg: 'bg-emerald-500/15',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    badgeLight: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    badgeDark: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    cardLight: 'bg-white border-emerald-200/80 hover:border-emerald-300',
    cardDark: 'bg-slate-900 border-emerald-500/25 hover:border-emerald-500/50',
    headerTintLight: 'bg-emerald-50/50',
    headerTintDark: 'bg-emerald-500/5',
  },
  video: {
    icon: <Video size={20} />,
    label: 'Video Clase',
    plural: 'Videos',
    isEvaluable: false,
    bar: 'bg-blue-500',
    iconBg: 'bg-blue-500/15',
    iconColor: 'text-blue-600 dark:text-blue-400',
    badgeLight: 'bg-blue-100 text-blue-800 border-blue-200',
    badgeDark: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    cardLight: 'bg-white border-blue-200/80 hover:border-blue-300',
    cardDark: 'bg-slate-900 border-blue-500/25 hover:border-blue-500/50',
    headerTintLight: 'bg-blue-50/50',
    headerTintDark: 'bg-blue-500/5',
  },
  link: {
    icon: <Link size={20} />,
    label: 'Enlace Web',
    plural: 'Enlaces',
    isEvaluable: false,
    bar: 'bg-purple-500',
    iconBg: 'bg-purple-500/15',
    iconColor: 'text-purple-600 dark:text-purple-400',
    badgeLight: 'bg-purple-100 text-purple-800 border-purple-200',
    badgeDark: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    cardLight: 'bg-white border-purple-200/80 hover:border-purple-300',
    cardDark: 'bg-slate-900 border-purple-500/25 hover:border-purple-500/50',
    headerTintLight: 'bg-purple-50/50',
    headerTintDark: 'bg-purple-500/5',
  },
  tarea: {
    icon: <ClipboardCheck size={20} />,
    label: 'Tarea Evaluable',
    plural: 'Tareas',
    isEvaluable: true,
    bar: 'bg-rose-500',
    iconBg: 'bg-rose-500/15',
    iconColor: 'text-rose-600 dark:text-rose-400',
    badgeLight: 'bg-rose-100 text-rose-800 border-rose-200',
    badgeDark: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    cardLight: 'bg-white border-rose-200 hover:border-rose-300 shadow-sm',
    cardDark: 'bg-slate-900 border-rose-500/30 hover:border-rose-500/60',
    headerTintLight: 'bg-rose-50/60',
    headerTintDark: 'bg-rose-500/10',
  },
  cuestionario: {
    icon: <HelpCircle size={20} />,
    label: 'Cuestionario',
    plural: 'Cuestionarios',
    isEvaluable: true,
    bar: 'bg-indigo-500',
    iconBg: 'bg-indigo-500/15',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
    badgeLight: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    badgeDark: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    cardLight: 'bg-white border-indigo-200 hover:border-indigo-300 shadow-sm',
    cardDark: 'bg-slate-900 border-indigo-500/30 hover:border-indigo-500/60',
    headerTintLight: 'bg-indigo-50/60',
    headerTintDark: 'bg-indigo-500/10',
  }
};

const VistaInteriorClase = ({ curso, volver, isDarkMode, rol, ocultarVolver = false }) => {
  const esDocente = rol === 'profesor' || rol === 'teacher' || rol === 'admin';
  const [lecciones, setLecciones] = useState([]);
  const [contenidosUnificados, setContenidosUnificados] = useState([]);
  const [statusMap, setStatusMap] = useState({}); 
  const [clasesExpandidas, setClasesExpandidas] = useState({});
  const [lapsosExpandidos, setLapsosExpandidos] = useState({ '1': true, '2': true, '3': true });
  const [itemsExpandidos, setItemsExpandidos] = useState({});
  const [filtroTipo, setFiltroTipo] = useState('todos'); // 'todos' | 'materiales' | 'tareas' | 'cuestionarios'
  const [loading, setLoading] = useState(true);
  const [itemSeleccionado, setItemSeleccionado] = useState(null);
  const [tabActiva, setTabActiva] = useState('contenido');
  const [estudiantesNotas, setEstudiantesNotas] = useState([]);
  const [cargandoReportes, setCargandoReportes] = useState(false);
  const accesoMateriaRegistradoRef = useRef(null);

  useEffect(() => {
    if (curso?.id) {
      cargarContenido();
      if (!esDocente && accesoMateriaRegistradoRef.current !== curso.id) {
        accesoMateriaRegistradoRef.current = curso.id;
        registrarAccesoMateria(curso.id);
      }
    }
  }, [curso?.id, esDocente]);

  useEffect(() => {
    if (curso?.id && tabActiva === 'reportes') {
      cargarReportes();
    }
  }, [tabActiva, curso?.id]);

  const toggleClase = (id) => {
    setClasesExpandidas(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleLapso = (lapNum) => {
    setLapsosExpandidos(prev => ({ ...prev, [lapNum]: !prev[lapNum] }));
  };

  const toggleItem = (id) => {
    setItemsExpandidos(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const todosItemsAbiertos = contenidosUnificados.length > 0 && contenidosUnificados.every(i => itemsExpandidos[i.id]);

  const alternarTodosItems = () => {
    const nuevoEstado = !todosItemsAbiertos;
    const mapa = {};
    contenidosUnificados.forEach(i => { mapa[i.id] = nuevoEstado; });
    setItemsExpandidos(mapa);
  };

  const cargarContenido = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { data: lessonsData } = await supabase
        .from('lessons')
        .select('*')
        .eq('class_id', curso.id)
        .order('created_at', { ascending: true });
      
      setLecciones(lessonsData || []);

      if (lessonsData?.length > 0) {
        const lessonIds = lessonsData.map(l => l.id);

        const [materialsRes, tasksRes] = await Promise.all([
          supabase.from('materials').select('*').in('lesson_id', lessonIds),
          supabase.from('tasks').select('*').in('lesson_id', lessonIds)
        ]);

        const unificados = [
          ...(materialsRes.data || []).map(m => ({ ...m, itemType: 'material' })),
          ...(tasksRes.data || []).map(t => ({ ...t, itemType: 'tarea', type: t.type || 'tarea' }))
        ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

        setContenidosUnificados(unificados);

        // Solo inicializar expandidas si el estado actual está vacío (primera carga de la materia)
        setClasesExpandidas(prev => {
          if (Object.keys(prev).length > 0) return prev;
          const expandidas = {};
          lessonsData.forEach(l => expandidas[l.id] = true);
          return expandidas;
        });

        setItemsExpandidos(prev => {
          const next = { ...prev };
          unificados.forEach(u => {
            if (next[u.id] === undefined) next[u.id] = true;
          });
          return next;
        });

        if (user) {
          const [taskSubs, quizAtts] = await Promise.all([
            supabase.from('task_submissions').select('task_id, score, feedback, status, created_at').eq('student_id', user.id),
            supabase.from('quiz_attempts').select('quiz_id, score, created_at').eq('student_id', user.id)
          ]);

          const newStatusMap = {};
          taskSubs.data?.forEach(s => { 
            newStatusMap[s.task_id] = { 
              submitted: true, 
              score: s.score, 
              feedback: s.feedback || '',
              status: s.status,
              isQuiz: false,
              date: new Date(s.created_at).toLocaleDateString()
            }; 
          });
          quizAtts.data?.forEach(a => { 
            newStatusMap[a.quiz_id] = { 
              submitted: true, 
              score: a.score,
              isQuiz: true,
              date: new Date(a.created_at).toLocaleDateString()
            }; 
          });
          setStatusMap(newStatusMap);
        }
      }
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const cargarReportes = async () => {
    setCargandoReportes(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const esDocente = rol === 'profesor' || rol === 'teacher' || rol === 'admin';

      let classReports = [];
      let wellnessReports = [];

      if (esDocente) {
        // 1. Obtener IDs de alumnos inscritos en esta materia
        const { data: enrollments } = await supabase
          .from('subject_enrollments')
          .select('student_id')
          .eq('class_id', curso.id);

        const studentIds = enrollments?.map(e => e.student_id) || [];

        if (studentIds.length > 0) {
          // 2. Obtener reportes técnicos de esta clase para todos
          const { data: cRep } = await supabase
            .from('classroom_reports')
            .select(`*, profiles:student_id (full_name, avatar_url, id_card)`)
            .eq('class_id', curso.id)
            .neq('issue_type', 'Acceso Aula');
          classReports = cRep || [];

          // 3. Obtener reportes de bienestar de estos alumnos
          const { data: wRep } = await supabase
            .from('wellness_reports')
            .select(`*, profiles:student_id (full_name, avatar_url, id_card)`)
            .in('student_id', studentIds);
          wellnessReports = wRep || [];
        }
      } else {
        // Estudiante: SOLO ver sus propios reportes de esta clase
        const { data: cRep } = await supabase
          .from('classroom_reports')
          .select(`*, profiles:student_id (full_name, avatar_url, id_card)`)
          .eq('class_id', curso.id)
          .eq('student_id', user.id)
          .neq('issue_type', 'Acceso Aula');
        classReports = cRep || [];

        const { data: wRep } = await supabase
          .from('wellness_reports')
          .select(`*, profiles:student_id (full_name, avatar_url, id_card)`)
          .eq('student_id', user.id);
        wellnessReports = wRep || [];
      }

      // 4. Combinar y marcar procedencia
      const combined = [
        ...classReports.map(r => ({ ...r, origin: 'aula', type: r.issue_type, title: r.item_title })),
        ...wellnessReports.map(r => ({ ...r, origin: 'bienestar', type: r.topic, title: 'Reporte de Convivencia' }))
      ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

      setEstudiantesNotas(combined);
    } catch (err) {
      console.error(err);
    } finally {
      setCargandoReportes(false);
    }
  };

  const lapsos = ['1', '2', '3'];

  const getStatusBadge = (status) => {
    switch(status) {
      case 'resolved': return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
      default: return 'bg-rose-500/10 text-rose-600 border-rose-500/20';
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-32">
      <div className="w-12 h-12 border-4 border-vinotinto-800 border-t-transparent rounded-full animate-spin mb-4" />
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Sincronizando Aula Virtual...</p>
    </div>
  );

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      
      {/* CABECERA */}
      <div className={`flex flex-col md:flex-row items-center justify-between p-8 rounded-[3rem] border transition-all ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-100 shadow-xl shadow-slate-200/50'}`}>
        <div>
          {!ocultarVolver && (
            <button
              onClick={volver}
              className={`text-[12px] font-black uppercase tracking-[0.2em] mb-3 flex items-center gap-2 hover:translate-x-2 transition-all ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}
            >
              <ChevronRight size={16} className="rotate-180" /> Volver a mis materias
            </button>
          )}
          <h2 className={`text-4xl font-black italic uppercase tracking-tighter ${isDarkMode ? 'text-slate-100' : 'text-vinotinto-800'}`}>
            {curso.title || curso.titulo}
          </h2>
          <div className="flex items-center gap-3 mt-2">
             <p className={`text-sm font-black uppercase tracking-widest ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
               Prof. <span className={`italic ${isDarkMode ? 'text-gold' : 'text-vinotinto-800'}`}>{(curso.profiles?.full_name || curso.instructor || 'Sin asignar').replace(/^prof\.?\s+/i, '')}</span>
             </p>
          </div>

        </div>
        {esDocente && (
          <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-[1.5rem] mt-6 md:mt-0">
            <button
              onClick={() => setTabActiva('contenido')}
              className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${tabActiva === 'contenido' ? 'bg-vinotinto-800 text-white shadow-lg' : 'text-slate-400 hover:text-vinotinto-600'}`}
            >
              Aula Virtual
            </button>
            <button
              onClick={() => setTabActiva('reportes')}
              className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${tabActiva === 'reportes' ? 'bg-vinotinto-800 text-white shadow-lg' : 'text-slate-400 hover:text-vinotinto-600'}`}
            >
              Reportes e Incidencias
            </button>
          </div>
        )}
      </div>

      {esDocente && tabActiva === 'reportes' ? (
        <div className="animate-fade-in space-y-8">
           <div className={`p-10 rounded-[3rem] border-2 transition-all ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100 shadow-xl'}`}>
              <div className="flex items-center gap-4 mb-10">
                <div className="w-12 h-12 bg-rose-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-rose-500/20"><HelpCircle size={24} /></div>
                <div>
                  <h3 className={`text-2xl font-black uppercase italic tracking-tighter ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                    {rol === 'student' || rol === 'estudiante' ? 'Mis Reportes e Incidencias' : 'Buzón de Incidencias'}
                  </h3>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    {rol === 'student' || rol === 'estudiante' ? 'Historial de tus reportes técnicos y de bienestar en esta materia' : 'Reportes técnicos y académicos de los alumnos'}
                  </p>
                </div>
              </div>

              <div className="grid gap-6">
                {cargandoReportes ? (
                  <div className="py-20 text-center font-black uppercase text-[10px] tracking-widest text-slate-300">Cargando reportes de aula...</div>
                ) : estudiantesNotas.length === 0 ? (
                  <div className="py-20 text-center opacity-40">
                    <CheckCircle2 size={48} className="mx-auto mb-4 text-emerald-500" />
                    <p className="text-sm font-black uppercase tracking-widest">No hay incidencias reportadas en esta materia</p>
                  </div>
                ) : estudiantesNotas.map((rep, idx) => (
                  <div key={idx} className={`p-8 rounded-[2.5rem] border-2 transition-all hover:border-rose-500/30 ${isDarkMode ? 'bg-slate-800/40 border-slate-800' : 'bg-slate-50/50 border-slate-100'}`}>
                    <div className="flex flex-col md:flex-row justify-between gap-6">
                      <div className="flex items-start gap-6">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg ${rep.status === 'resolved' ? 'bg-emerald-500' : 'bg-rose-500'} text-white`}>
                          {rep.status === 'resolved' ? <CheckCircle2 size={24} /> : <AlertTriangle size={24} />}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-3 mb-2">
                            <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border ${rep.origin === 'bienestar' ? 'bg-amber-500/10 text-amber-600 border-amber-500/20' : 'bg-blue-500/10 text-blue-600 border-blue-500/20'}`}>
                              {rep.origin === 'bienestar' ? 'Bienestar' : 'Aula'}
                            </span>
                            <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border ${getStatusBadge(rep.status)}`}>
                              {rep.type}
                            </span>
                            <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1.5 uppercase tracking-widest">
                              <Clock size={12} /> {new Date(rep.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          <h4 className={`text-xl font-black uppercase tracking-tighter mb-1 ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                            {rep.title || 'Sin Título'}
                          </h4>
                          <div className="flex items-center gap-3 mb-4">
                            {rep.is_anonymous ? (
                              <div className="w-6 h-6 bg-slate-200 rounded-lg flex items-center justify-center text-[10px] font-black text-slate-500"><User size={12} /></div>
                            ) : rep.profiles?.avatar_url ? (
                              <img src={rep.profiles.avatar_url} className="w-6 h-6 rounded-lg object-cover" />
                            ) : (
                              <div className="w-6 h-6 bg-slate-200 rounded-lg flex items-center justify-center text-[10px] font-black text-slate-500">{rep.profiles?.full_name?.[0] || '?'}</div>
                            )}
                            <p className="text-xs font-bold text-slate-500 italic">
                              {rep.is_anonymous ? 'Reporte Anónimo' : <>Por: <span className="text-vinotinto-800 font-black">{rep.profiles?.full_name || 'Desconocido'}</span></>}
                            </p>
                          </div>
                          {rep.description && (
                            <div className={`p-5 rounded-2xl text-sm italic font-medium leading-relaxed ${isDarkMode ? 'bg-slate-900 text-slate-400' : 'bg-white text-slate-600 shadow-inner'}`}>
                              "{rep.description}"
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 self-end md:self-start">
                        <span className={`text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-xl ${rep.status === 'resolved' ? 'bg-emerald-500 text-white' : 'bg-rose-100 text-rose-600'}`}>
                          {rep.status === 'resolved' ? 'Solucionado' : 'Pendiente'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
           </div>
        </div>
      ) : lecciones.length === 0 ? (
        <div className={`py-24 px-8 text-center rounded-[3rem] border-2 border-dashed ${isDarkMode ? 'bg-slate-900/40 border-slate-800 text-slate-400' : 'bg-white border-slate-200 text-slate-400'}`}>
          <BookOpen size={48} className="mx-auto mb-4 opacity-40" />
          <h3 className={`text-lg font-black uppercase italic tracking-tight ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>
            Aún no hay temas publicados en esta materia
          </h3>
          <p className="text-xs font-medium mt-2 opacity-75">
            Cuando el docente publique lecciones, materiales o tareas aparecerán aquí organizados por lapso.
          </p>
        </div>
      ) : (
        <>
          {/* BARRA DE FILTROS Y CONTROL DE DESPLIEGUE */}
          {(() => {
            const totalMateriales = contenidosUnificados.filter(i => i.itemType === 'material').length;
            const totalTareas = contenidosUnificados.filter(i => i.itemType === 'tarea' && i.type !== 'cuestionario').length;
            const totalCuestionarios = contenidosUnificados.filter(i => i.type === 'cuestionario').length;
            const tabsFiltro = [
              { id: 'todos', label: 'Todo', count: contenidosUnificados.length, activeClass: 'bg-vinotinto-800 text-white shadow-lg shadow-vinotinto-900/20' },
              { id: 'materiales', label: 'Materiales', count: totalMateriales, activeClass: 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' },
              { id: 'tareas', label: 'Tareas', count: totalTareas, activeClass: 'bg-rose-600 text-white shadow-lg shadow-rose-600/20' },
              { id: 'cuestionarios', label: 'Cuestionarios', count: totalCuestionarios, activeClass: 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' },
            ];

            return (
              <div className={`p-4 md:p-5 rounded-[2rem] border flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 ${isDarkMode ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-100 shadow-sm'}`}>
                <div className="flex flex-wrap items-center gap-2">
                  {tabsFiltro.map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFiltroTipo(tab.id)}
                      className={`px-4 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
                        filtroTipo === tab.id
                          ? tab.activeClass
                          : isDarkMode
                            ? 'bg-slate-800/80 text-slate-400 hover:text-white'
                            : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/70'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${filtroTipo === tab.id ? 'bg-white/20 text-white' : isDarkMode ? 'bg-slate-900 text-slate-300' : 'bg-white text-slate-600'}`}>
                        {tab.count}
                      </span>
                    </button>
                  ))}
                </div>

                {contenidosUnificados.length > 0 && (
                  <button
                    type="button"
                    onClick={alternarTodosItems}
                    className={`px-4 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider border transition-all flex items-center justify-center gap-2 shrink-0 ${
                      isDarkMode
                        ? 'bg-slate-800 border-slate-700 text-slate-200 hover:border-gold/50'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-vinotinto-800/40 hover:text-vinotinto-800'
                    }`}
                  >
                    {todosItemsAbiertos ? <ChevronsDownUp size={15} /> : <ChevronsUpDown size={15} />}
                    {todosItemsAbiertos ? 'Ocultar contenidos' : 'Mostrar contenidos'}
                  </button>
                )}
              </div>
            );
          })()}

          {(() => {
            const filtrarItem = (item) => {
              if (filtroTipo === 'todos') return true;
              if (filtroTipo === 'materiales') return item.itemType === 'material';
              if (filtroTipo === 'tareas') return item.itemType === 'tarea' && item.type !== 'cuestionario';
              if (filtroTipo === 'cuestionarios') return item.type === 'cuestionario';
              return true;
            };

            const hoyStr = new Date().toISOString().split('T')[0];

            const renderItemCard = (item) => {
              const config = tipoConfig[item.type] || tipoConfig.texto;
              const status = statusMap[item.id];
              const itemAbierto = itemsExpandidos[item.id] !== false;
              const estaVencida = config.isEvaluable && !status?.submitted && item.due_date && item.due_date < hoyStr;
              const estaCalificado = status?.submitted && status.score !== null && status.score !== undefined && !status.isQuiz;

              return (
                <div
                  key={item.id}
                  className={`relative rounded-[1.75rem] border-2 overflow-hidden transition-all duration-300 ${isDarkMode ? config.cardDark : config.cardLight}`}
                >
                  {/* Barra lateral de color distintivo */}
                  <div className={`absolute left-0 top-0 bottom-0 w-2 ${config.bar}`} />

                  {/* CABECERA CLICABLE DEL CONTENIDO CON FLECHA DE DESPLIEGUE */}
                  <button
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    aria-expanded={itemAbierto}
                    aria-label={`${itemAbierto ? 'Ocultar' : 'Mostrar'} ${item.title}`}
                    className={`w-full text-left p-4 md:p-5 pl-6 md:pl-8 flex items-center justify-between gap-4 transition-colors ${
                      itemAbierto
                        ? (isDarkMode ? config.headerTintDark : config.headerTintLight)
                        : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 ${config.iconBg} ${config.iconColor}`}>
                        {React.cloneElement(config.icon, { size: 22 })}
                      </div>
                      <div className="flex flex-col min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-lg uppercase tracking-wider border ${isDarkMode ? config.badgeDark : config.badgeLight}`}>
                            {config.label}
                          </span>
                          {item.points && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-300 uppercase tracking-wider">
                              {item.points} PTS
                            </span>
                          )}
                          {item.due_date && (
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg flex items-center gap-1 ${
                              estaVencida
                                ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            }`}>
                              <Clock size={11} /> {estaVencida ? `Vencida (${item.due_date})` : `Límite: ${item.due_date}`}
                            </span>
                          )}
                        </div>
                        <h5 className={`text-base md:text-lg font-black uppercase italic tracking-tight truncate ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                          {item.title}
                        </h5>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 flex-shrink-0">
                      {/* Estado visible siempre (incluso cuando el ítem está oculto) */}
                      {config.isEvaluable && (
                        status?.submitted ? (
                          <div className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[10px] font-black uppercase tracking-wider ${
                            estaCalificado
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-200 dark:border-indigo-500/30'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-500/30'
                          }`}>
                            <CheckCircle2 size={13} />
                            <span>{estaCalificado ? 'Calificado' : (status.isQuiz ? 'Completado' : 'Entregado')}</span>
                            {status.score !== null && status.score !== undefined && (
                              <span className="ml-1 px-1.5 py-0.5 bg-indigo-600 text-white rounded-md text-[10px]">
                                {status.isQuiz ? `${status.score}%` : `${status.score}/${item.points || 20}`}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[10px] font-black uppercase tracking-wider ${
                            estaVencida
                              ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/30'
                              : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30'
                          }`}>
                            <Clock size={12} /> {estaVencida ? 'Vencida' : 'Pendiente'}
                          </span>
                        )
                      )}

                      {/* FLECHA DE DESPLIEGUE INDIVIDUAL */}
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-all duration-300 ${
                          itemAbierto
                            ? `${config.bar} text-white border-transparent rotate-180 shadow-md`
                            : isDarkMode
                              ? 'bg-slate-800 border-slate-700 text-slate-300'
                              : 'bg-white border-slate-200 text-slate-500'
                        }`}
                      >
                        <ChevronDown size={18} />
                      </span>
                    </div>
                  </button>

                  {/* CUERPO COLAPSABLE DEL CONTENIDO */}
                  <AnimatePresence initial={false}>
                    {itemAbierto && (
                      <Motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden"
                      >
                        <div className={`px-6 md:px-8 py-5 border-t space-y-4 ${isDarkMode ? 'border-slate-800/80' : 'border-slate-100'}`}>
                          {status?.feedback && (
                            <div className={`px-5 py-3.5 rounded-2xl border-l-4 text-xs font-medium italic ${isDarkMode ? 'bg-indigo-950/40 border-indigo-500 text-indigo-200' : 'bg-indigo-50 border-indigo-500 text-indigo-900'}`}>
                              <span className="not-italic font-black uppercase tracking-widest text-[10px] mr-2 text-indigo-600 dark:text-indigo-300">Comentario del Docente:</span>
                              "{status.feedback}"
                            </div>
                          )}

                          {item.type === 'texto' ? (
                            <div className={`p-6 rounded-2xl border-l-4 text-sm md:text-base leading-relaxed font-medium ${isDarkMode ? 'bg-slate-800/50 border-l-amber-500 text-slate-200' : 'bg-amber-50/40 border-l-amber-500 text-slate-700'}`}>
                              <div className="whitespace-pre-wrap">{item.description}</div>
                              {item.source && (
                                <div className={`mt-4 pt-3 border-t ${isDarkMode ? 'border-slate-700' : 'border-amber-200/60'}`}>
                                  <p className="text-[11px] font-bold text-slate-400 flex items-center gap-2">
                                    <Link size={12} /> Fuente: <span className={`italic font-bold ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>{item.source}</span>
                                  </p>
                                </div>
                              )}
                            </div>
                          ) : item.type === 'video' ? (
                            <div className="space-y-4">
                              <div className="flex flex-col lg:flex-row gap-6 items-start">
                                {item.description && (
                                  <div className={`flex-1 text-sm md:text-base font-medium leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                                    <div className="whitespace-pre-wrap">{item.description}</div>
                                  </div>
                                )}
                                <div className={`w-full lg:w-[400px] aspect-video rounded-2xl overflow-hidden border-2 flex-shrink-0 ${isDarkMode ? 'border-slate-700 shadow-lg' : 'border-blue-100 shadow-md'}`}>
                                  {item.url?.includes('youtube.com') || item.url?.includes('youtu.be') ? (
                                    <iframe className="w-full h-full" src={`https://www.youtube.com/embed/${item.url.includes('v=') ? item.url.split('v=')[1].split('&')[0] : item.url.split('/').pop()}`} title={item.title} frameBorder="0" allowFullScreen></iframe>
                                  ) : (
                                    <video src={item.url} controls className="w-full h-full object-cover" />
                                  )}
                                </div>
                              </div>
                              {item.source && (
                                <p className="text-[11px] font-bold text-slate-400 flex items-center gap-2">
                                  <Link size={12} /> Fuente del Recurso: <span className={`italic ${isDarkMode ? 'text-blue-300' : 'text-blue-700'}`}>{item.source}</span>
                                </p>
                              )}
                            </div>
                          ) : (
                            <div className="space-y-4">
                              {item.description && (
                                <div className={`text-sm md:text-base font-medium leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                                  <div className="whitespace-pre-wrap">{item.description}</div>
                                </div>
                              )}
                              <div className="flex flex-wrap items-center gap-3 pt-1">
                                {item.type === 'guia' || item.type === 'link' ? (
                                  <a
                                    href={item.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`px-6 py-3 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition-all shadow-md hover:scale-[1.02] active:scale-95 flex items-center gap-2.5 ${
                                      item.type === 'guia' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-purple-600 hover:bg-purple-700'
                                    }`}
                                  >
                                    {item.type === 'guia' ? <DownloadCloud size={17} /> : <Link size={17} />}
                                    {item.type === 'guia' ? 'Descargar Archivo' : 'Abrir Enlace Externo'}
                                  </a>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setItemSeleccionado(item)}
                                    className={`px-7 py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition-all shadow-md active:scale-95 ${
                                      status?.submitted
                                        ? isDarkMode
                                          ? 'bg-slate-800 text-slate-200 border border-slate-600 hover:bg-slate-700'
                                          : 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200'
                                        : item.type === 'cuestionario'
                                          ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                                          : 'bg-rose-600 hover:bg-rose-700 text-white'
                                    }`}
                                  >
                                    {item.type === 'tarea'
                                      ? (status?.submitted ? '✅ Revisar Entrega / Nota' : '🚀 Realizar Entrega')
                                      : (status?.submitted ? '📊 Ver Resultados' : '📝 Iniciar Cuestionario')}
                                  </button>
                                )}
                              </div>
                              {item.source && (
                                <p className="text-[11px] font-bold text-slate-400 flex items-center gap-2 pt-1">
                                  <Link size={12} /> Referencia: <span className={`italic ${isDarkMode ? 'text-gold' : 'text-vinotinto-800'}`}>{item.source}</span>
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      </Motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            };

            const hayAlgunResultado = contenidosUnificados.some(filtrarItem);

            if (filtroTipo !== 'todos' && !hayAlgunResultado) {
              return (
                <div className={`py-16 px-8 text-center rounded-[2.5rem] border-2 border-dashed ${isDarkMode ? 'bg-slate-900/40 border-slate-800 text-slate-400' : 'bg-white border-slate-200 text-slate-400'}`}>
                  <Layers size={40} className="mx-auto mb-3 opacity-40" />
                  <p className="text-sm font-black uppercase tracking-wider">No hay contenidos en esta categoría todavía</p>
                </div>
              );
            }

            return lapsos.map(lapNum => {
              const clasesDelLapso = lecciones.filter(l => l.lapso === lapNum);
              if (clasesDelLapso.length === 0) return null;

              const lapsoAbierto = lapsosExpandidos[lapNum] !== false;
              const itemsDelLapso = clasesDelLapso.flatMap(l => contenidosUnificados.filter(m => m.lesson_id === l.id && filtrarItem(m)));
              if (filtroTipo !== 'todos' && itemsDelLapso.length === 0) return null;

              return (
                <div key={lapNum} className="space-y-6 mb-14">
                  {/* SEPARADOR LAPSO COLAPSABLE */}
                  <div className="relative flex items-center justify-center">
                    <div className="absolute inset-0 flex items-center">
                      <div className={`w-full border-t-2 ${isDarkMode ? 'border-slate-800' : 'border-vinotinto-800/20'}`}></div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleLapso(lapNum)}
                      aria-expanded={lapsoAbierto}
                      className={`relative px-8 py-2.5 rounded-full border-2 shadow-lg flex items-center gap-3.5 transition-all hover:scale-[1.02] ${isDarkMode ? 'bg-slate-900 border-slate-700 hover:border-gold/50' : 'bg-white border-vinotinto-800 shadow-vinotinto-800/10'}`}
                    >
                      <div className="w-8 h-8 bg-vinotinto-800 rounded-full flex items-center justify-center text-white shadow">
                        <span className="text-sm font-black italic">{lapNum}</span>
                      </div>
                      <h2 className={`text-base md:text-lg font-black uppercase tracking-[0.25em] italic ${isDarkMode ? 'text-slate-100' : 'text-vinotinto-800'}`}>
                        LAPSO {lapNum}
                      </h2>
                      <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${isDarkMode ? 'bg-slate-800 text-slate-300' : 'bg-vinotinto-50 text-vinotinto-800'}`}>
                        {itemsDelLapso.length}
                      </span>
                      <ChevronDown size={18} className={`transition-transform duration-300 ${isDarkMode ? 'text-slate-300' : 'text-vinotinto-800'} ${lapsoAbierto ? 'rotate-180' : ''}`} />
                    </button>
                  </div>

                  <AnimatePresence initial={false}>
                    {lapsoAbierto && (
                      <Motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden"
                      >
                        <div className="grid gap-5 px-1 pt-2">
                          {clasesDelLapso.map((lec, idx) => {
                            const itemsLecTodos = contenidosUnificados.filter(m => m.lesson_id === lec.id);
                            const itemsLec = itemsLecTodos.filter(filtrarItem);
                            if (filtroTipo !== 'todos' && itemsLec.length === 0) return null;

                            const materialesLec = itemsLec.filter(i => i.itemType === 'material');
                            const evaluablesLec = itemsLec.filter(i => i.itemType === 'tarea');
                            const estaExpandida = clasesExpandidas[lec.id];

                            // Conteo por tipo para chips de resumen en cabecera del tema
                            const conteoTipos = Object.entries(tipoConfig)
                              .map(([key, cfg]) => ({
                                key,
                                cfg,
                                count: itemsLecTodos.filter(i => i.type === key).length
                              }))
                              .filter(x => x.count > 0);

                            return (
                              <div key={lec.id} className={`group rounded-[2rem] border-2 transition-all duration-300 overflow-hidden ${estaExpandida ? (isDarkMode ? 'bg-slate-900/60 border-vinotinto-800/70 shadow-xl' : 'bg-white border-vinotinto-800/30 shadow-lg shadow-vinotinto-800/5') : (isDarkMode ? 'bg-slate-900/40 border-slate-800' : 'bg-white border-slate-100 hover:border-vinotinto-800/40 shadow-sm')}`}>
                                <button
                                  type="button"
                                  onClick={() => toggleClase(lec.id)}
                                  aria-expanded={!!estaExpandida}
                                  className={`w-full text-left flex items-center justify-between p-5 md:p-6 transition-colors ${estaExpandida && (isDarkMode ? 'bg-vinotinto-800/10' : 'bg-vinotinto-50/40')}`}
                                >
                                  <div className="flex items-center gap-5 min-w-0">
                                    <div className={`w-12 h-12 rounded-2xl flex flex-col items-center justify-center font-black transition-all flex-shrink-0 ${estaExpandida ? 'bg-vinotinto-800 text-white shadow-lg' : isDarkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                                      <span className="text-[8px] opacity-75">TEMA</span>
                                      <span className="text-lg leading-none">{idx + 1}</span>
                                    </div>
                                    <div className="min-w-0">
                                      <h4 className={`text-lg md:text-xl font-black uppercase italic tracking-tight leading-tight truncate ${estaExpandida ? (isDarkMode ? 'text-white' : 'text-vinotinto-800') : (isDarkMode ? 'text-slate-200' : 'text-slate-800')}`}>
                                        {lec.title}
                                      </h4>
                                      {/* Chips de resumen por tipo */}
                                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                        {conteoTipos.length > 0 ? conteoTipos.map(({ key, cfg, count }) => (
                                          <span
                                            key={key}
                                            className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${isDarkMode ? cfg.badgeDark : cfg.badgeLight}`}
                                          >
                                            {count} {count === 1 ? cfg.label : cfg.plural}
                                          </span>
                                        )) : (
                                          <span className="text-[10px] font-bold uppercase text-slate-400 italic">Sin contenidos aún</span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  <span className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 flex-shrink-0 ${estaExpandida ? 'rotate-180 bg-vinotinto-800 text-white shadow-md' : isDarkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-400'}`}>
                                    <ChevronDown size={20} />
                                  </span>
                                </button>

                                <AnimatePresence initial={false}>
                                  {estaExpandida && (
                                    <Motion.div
                                      initial={{ height: 0, opacity: 0 }}
                                      animate={{ height: 'auto', opacity: 1 }}
                                      exit={{ height: 0, opacity: 0 }}
                                      transition={{ duration: 0.25 }}
                                      className="overflow-hidden"
                                    >
                                      <div className={`p-5 md:p-7 space-y-6 border-t ${isDarkMode ? 'border-slate-800/80' : 'border-slate-100'}`}>
                                        {itemsLec.length === 0 ? (
                                          <div className="py-10 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                                            <p className="text-[11px] font-black uppercase tracking-widest text-slate-400 italic">Sin material publicado en este tema</p>
                                          </div>
                                        ) : (
                                          <>
                                            {/* BLOQUE 1: MATERIAL DE ESTUDIO */}
                                            {materialesLec.length > 0 && (
                                              <div className="space-y-3">
                                                <div className="flex items-center gap-2 px-1">
                                                  <BookOpen size={14} className="text-blue-500" />
                                                  <span className={`text-[11px] font-black uppercase tracking-[0.2em] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                                    Material de Estudio ({materialesLec.length})
                                                  </span>
                                                  <div className={`flex-1 h-px ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`} />
                                                </div>
                                                <div className="space-y-3">
                                                  {materialesLec.map(renderItemCard)}
                                                </div>
                                              </div>
                                            )}

                                            {/* BLOQUE 2: ACTIVIDADES EVALUABLES */}
                                            {evaluablesLec.length > 0 && (
                                              <div className="space-y-3">
                                                <div className="flex items-center gap-2 px-1">
                                                  <ClipboardCheck size={14} className="text-rose-500" />
                                                  <span className={`text-[11px] font-black uppercase tracking-[0.2em] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                                    Actividades Evaluables ({evaluablesLec.length})
                                                  </span>
                                                  <div className={`flex-1 h-px ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`} />
                                                </div>
                                                <div className="space-y-3">
                                                  {evaluablesLec.map(renderItemCard)}
                                                </div>
                                              </div>
                                            )}
                                          </>
                                        )}
                                      </div>
                                    </Motion.div>
                                  )}
                                </AnimatePresence>
                              </div>
                            );
                          })}
                        </div>
                      </Motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            });
          })()}
        </>
      )}

      <ModalVistaContenido key={itemSeleccionado?.id}
        isOpen={!!itemSeleccionado}
        onClose={() => { setItemSeleccionado(null); cargarContenido(); }}
        isDarkMode={isDarkMode}
        item={itemSeleccionado}
        claseId={curso?.id}
        professorId={curso?.instructor_id || curso?.professor_id}
        isStudentView={true}
        trackStudentView={!esDocente}
      />
    </div>
  );
};

export default VistaInteriorClase;
