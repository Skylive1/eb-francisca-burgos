import React, { useState, useEffect, useRef } from 'react';
import { motion as Motion } from 'framer-motion';
import { supabase, schoolRoute } from '../../lib/supabaseClient';

// Importamos todas nuestras piezas de Lego en español
import MenuLateral from './MenuLateral';
import VistaInteriorClase from './VistaInteriorClase';
import MenuTareasDropdown from './MenuTareasDropdown';
import CalendarioWidget from './CalendarioWidget';
import VlogEscolar from './VlogEscolar';
import SidebarDashboard from './SidebarDashboard';
import TarjetaClase from './TarjetaClase';
import PieDePagina from './PieDePagina';
import SettingsPanel from './SettingsPanel';
import AIAssistantBubble from './AIAssistantBubble';
import FinanzasEstudiante from './FinanzasEstudiante';
import BuzonBienestar from './BuzonBienestar';
import BoletinDigital from './BoletinDigital';
import CalendarioEscolar from './CalendarioEscolar';
import { Menu, Sparkles, BookOpen, Clock } from 'lucide-react';
import Cabecera from './Cabecera';
import GestionPerfil from './GestionPerfil';
import SolicitudesAdmin from './SolicitudesAdmin';
import Inscripciones from './Inscripciones';
import GestionCalificaciones from './GestionCalificaciones';
import { INSTITUCION_AVATAR, getAvatarInfo, handleAvatarError } from '../../lib/avatarHelper';

// Variantes de animación reutilizables
const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: i * 0.08, ease: 'easeOut' }
  })
};

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07 } }
};

/**
 * COMPONENTE: PantallaPrincipal (DashboardLayout)
 */
const PantallaPrincipal = ({ onLogout, rol }) => {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [cursoSeleccionado, setCursoSeleccionado] = useState(null);
  const [subSeccionActiva, setSubSeccionActiva] = useState((rol === 'profesor' || rol === 'teacher' || rol === 'admin') ? 'boletin' : 'aula-virtual');
  const [ajustesAbiertos, setAjustesAbiertos] = useState(false);
  const [infoUsuario, setInfoUsuario] = useState({
    nombre: '',
    cargo: '',
    img: '',
    email: ''
  });

  const accesoRegistradoRef = useRef(false);

  const alternarMenu = () => setMenuAbierto(!menuAbierto);
  const cerrarMenu = () => setMenuAbierto(false);

  // 1. CARGA INICIAL DE SESIÓN Y PERFIL
  useEffect(() => {
    const inicializarDashboard = async () => {
      // Usamos getSession para rapidez inicial, luego getUser para seguridad si es necesario
      const { data: { user: verified } } = await supabase.auth.getUser();
      if (!verified) { onLogout(); return; }
      const user = verified;
      // Cargar Perfil
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      
      const route = schoolRoute(profile?.role);
      if (!route) {
        try { await supabase.auth.signOut({ scope: 'local' }); }
        finally { window.location.replace('/portal'); }
        return;
      }
      if (route !== '/dashboard') { window.location.replace(route); return; }
      if (profile) {
        setInfoUsuario({
          nombre: profile.full_name,
          cargo: `Estudiante • ${profile.grade || profile.grade_level || 'Grado no asignado'}`,
          img: getAvatarInfo(profile.avatar_url).src,
          avatar_url: profile.avatar_url,
          email: profile.email || user.email,
          cedula: profile.id_card,
          telefono: profile.phone,
          id: user.id
        });

        // Una vez que tenemos el perfil y usuario, cargamos las clases
        fetchClases(user.id);

      }
    };

    inicializarDashboard();
  }, [onLogout, rol]);

  // 2. FUNCIÓN PARA CARGAR CLASES
  const fetchClases = async (userId) => {
    setLoadingClases(true);
    setClassError(false);
    try {
      const esDocente = rol === 'profesor' || rol === 'teacher';

      if (esDocente) {
        // SI ES DOCENTE: Buscamos las clases donde él es el profesor
        const { data, error } = await supabase
          .from('classes')
          .select('*, profiles!classes_instructor_id_fkey(full_name)')
          .eq('instructor_id', userId)
          .order('title');
        
        if (error) throw error;
        
        const transformed = (data || []).map(c => ({
          id: c.id,
          titulo: c.title,
          instructor: c.profiles?.full_name || 'Sin docente',
          colorFondo: c.color_bg || 'bg-blue-200',
          instructor_id: c.instructor_id
        }));
        setCursosEjemplo(transformed);
      } else {
        // SI ES ESTUDIANTE: Buscamos sus inscripciones
        const { data: enrollments, error: enrollmentError } = await supabase
          .from('subject_enrollments')
          .select('class_id')
          .eq('student_id', userId);

        if (enrollmentError) throw enrollmentError;
        const classIds = enrollments?.map(e => e.class_id) || [];

        if (classIds.length > 0) {
          const { data, error } = await supabase
            .from('classes')
            .select('*, profiles!classes_instructor_id_fkey(full_name)')
            .in('id', classIds)
            .order('title');

          if (error) throw error;

          const transformed = (data || []).map(c => ({
            id: c.id,
            titulo: c.title,
            title: c.title,
            instructor: c.profiles?.full_name || 'Sin docente',
            profiles: c.profiles,
            colorFondo: c.color_bg || 'bg-blue-200',
            instructor_id: c.instructor_id
          }));
          setCursosEjemplo(transformed);
        }
      }
    } catch (error) {
      setClassError(true);
      console.error("Error fetching classes:", error);
    } finally {
      setLoadingClases(false);
    }
  };

  const [cursosEjemplo, setCursosEjemplo] = useState([]);
  const [classError,setClassError] = useState(false);
  const [loadingClases, setLoadingClases] = useState(true);

  // Función para manejar el clic en una tarea (Calendario o Dropdown)
  const manejarIrATarea = (tarea) => {
    if (!tarea) return;
    // Priorizar coincidencia exacta por class_id; respaldo por nombre de materia
    let curso = tarea.class_id ? cursosEjemplo.find(c => c.id === tarea.class_id) : null;
    if (!curso && tarea.materia) {
      const matUpper = tarea.materia.toUpperCase();
      curso = cursosEjemplo.find(c =>
        c.titulo?.toUpperCase().includes(matUpper) ||
        matUpper.includes(c.titulo?.toUpperCase().split(' ')[0])
      );
    }
    if (curso) {
      setCursoSeleccionado(curso);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (!infoUsuario.id) return <p role="status">Verificando acceso al aula…</p>;

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans text-gray-800 relative z-0">
      
      {/* Nuevo Fondo Moderno - Optimizado para Rendimiento */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] bg-vinotinto/5 blur-[60px] rounded-full mix-blend-multiply"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-[600px] h-[600px] bg-gold/10 blur-[80px] rounded-full mix-blend-multiply opacity-60"></div>
        <div className="absolute top-[30%] left-[20%] w-[400px] h-[400px] bg-blue-100/20 blur-[50px] rounded-full mix-blend-multiply opacity-40"></div>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(255,255,255,0.8)_100%)]"></div>
      </div>
      
      <SidebarDashboard 
        isOpen={menuAbierto}
        onClose={() => setMenuAbierto(false)}
        activa={subSeccionActiva} 
        alCambiar={(seccion) => {
          setSubSeccionActiva(seccion);
          setCursoSeleccionado(null);
        }} 
        onLogout={onLogout}
        rol={rol}
        infoUsuario={infoUsuario}
        onOpenSettings={() => setAjustesAbiertos(true)}
      />

      <div className="flex-1 flex flex-col overflow-hidden relative">
        <Cabecera 
          toggleSidebar={() => setMenuAbierto(true)} 
          onLogout={onLogout} 
          rol={rol} 
          usuario={infoUsuario}
          onNavigate={(seccion) => {
            setSubSeccionActiva(seccion);
            setCursoSeleccionado(null);
          }}
        />
        
        <main className="flex-1 overflow-y-auto relative custom-scrollbar bg-white/60 backdrop-blur-xl shadow-[inset_0_0_100px_rgba(255,255,255,0.3)]">
          {/* El grid punteado se elimina para dar paso al nuevo diseño limpio y moderno */}

          <div className="max-w-[1400px] mx-auto min-h-screen relative z-10">
            
            {!cursoSeleccionado ? (
              <Motion.div
                key={subSeccionActiva}
                initial="hidden"
                animate="visible"
                variants={staggerContainer}
                className="p-8"
              >
                {subSeccionActiva === 'vlog' ? (
                  <VlogEscolar rol={rol} />
                ) : (subSeccionActiva === 'finanzas' && rol !== 'profesor') ? (
                  <FinanzasEstudiante />
                ) : (subSeccionActiva === 'solicitudes' && rol === 'admin') ? (
                  <SolicitudesAdmin />
                ) : (subSeccionActiva === 'bienestar' && rol !== 'profesor') ? (
                  <BuzonBienestar />
                ) : subSeccionActiva === 'boletin' ? (
                  (rol === 'profesor' || rol === 'teacher' || rol === 'admin') ? (
                    <GestionCalificaciones rol={rol} isDarkMode={false} />
                  ) : (
                    <BoletinDigital />
                  )
                ) : subSeccionActiva === 'inscripciones' ? (
                  <Inscripciones />
                ) : subSeccionActiva === 'perfil' ? (
                  <GestionPerfil 
                    infoUsuario={infoUsuario} 
                    rol={rol}
                    onVolver={() => setSubSeccionActiva('aula-virtual')}
                    alActualizar={(nuevosDatos) => setInfoUsuario(prev => ({
                      ...prev,
                      nombre: nuevosDatos.full_name || nuevosDatos.nombre || prev.nombre,
                      img: getAvatarInfo(nuevosDatos.avatar_url ?? nuevosDatos.img).src,
                      avatar_url: nuevosDatos.avatar_url ?? null,
                      email: nuevosDatos.email || prev.email,
                      cedula: nuevosDatos.cedula ?? prev.cedula,
                      telefono: nuevosDatos.telefono ?? prev.telefono,
                    }))}
                  />
                ) : (subSeccionActiva === 'aula-virtual' || subSeccionActiva === 'aula') ? (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* COLUMNA IZQUIERDA: CLASES (9/12) - MÁS ESPACIO */}
                    <div className="lg:col-span-9 space-y-8">

                      {/* BANNER DE BIENVENIDA PREMIUM AL ESTUDIANTE */}
                      <Motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="relative overflow-hidden rounded-[2.5rem] p-8 md:p-10 border border-white/20 shadow-2xl bg-gradient-to-r from-vinotinto-900 via-slate-900 to-rose-950 text-white"
                      >
                        {/* Adornos de fondo con brillos y desenfoque */}
                        <div className="absolute top-0 right-0 w-80 h-80 bg-gold/10 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
                        <div className="absolute bottom-0 left-10 w-60 h-60 bg-vinotinto/20 rounded-full blur-[80px] translate-y-1/3 pointer-events-none"></div>

                        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-8">
                          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
                            {(() => {
                              const studentAvatar = getAvatarInfo(infoUsuario.avatar_url || infoUsuario.img);
                              return (
                                <button
                                  type="button"
                                  onClick={() => setSubSeccionActiva('perfil')}
                                  title="Ir a Mi Perfil"
                                  className="relative group shrink-0"
                                >
                                  <div className="w-20 h-20 md:w-24 md:h-24 rounded-full overflow-hidden border-4 border-gold/80 bg-white shadow-2xl group-hover:scale-105 transition-transform">
                                    <img
                                      src={studentAvatar.src}
                                      alt={infoUsuario.nombre || 'Estudiante'}
                                      onError={handleAvatarError}
                                      className={`w-full h-full ${studentAvatar.imgClass}`}
                                    />
                                  </div>
                                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-full bg-gold text-vinotinto-950 text-[8px] font-black uppercase tracking-widest shadow-md opacity-95 group-hover:opacity-100">
                                    Mi Perfil
                                  </span>
                                </button>
                              );
                            })()}
                            <div className="space-y-3">
                              <div className="flex items-center gap-3">
                                <span className="bg-gold/20 text-gold px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-gold/30 flex items-center gap-1.5 animate-pulse">
                                  <Sparkles className="w-3 h-3 text-gold" /> Aula Virtual Estudiante
                                </span>
                              </div>
                              <h1 className="text-3xl md:text-5xl font-display font-black tracking-tighter uppercase italic leading-none">
                                ¡Bienvenido, <span className="bg-gradient-to-r from-gold via-yellow-200 to-white bg-clip-text text-transparent">{infoUsuario.nombre || 'Estudiante'}</span>! ✨
                              </h1>
                              <p className="text-sm text-slate-300 max-w-xl font-medium tracking-wide">
                                Es un excelente día para aprender algo nuevo. Tu aula virtual se encuentra lista y configurada para tu jornada de hoy.
                              </p>
                            </div>
                          </div>

                          {/* Estadísticas rápidas / Atajos */}
                          <div className="flex flex-wrap gap-4 self-start xl:self-end">
                            <div className="bg-white/5 backdrop-blur-md rounded-2xl p-4 border border-white/10 flex items-center gap-3.5 hover:bg-white/10 transition-colors">
                              <div className="w-10 h-10 rounded-xl bg-gold/20 flex items-center justify-center text-gold">
                                <BookOpen className="w-5 h-5" />
                              </div>
                              <div>
                                <span className="block text-[10px] font-black uppercase text-slate-400 tracking-wider">Materias</span>
                                <span className="text-lg font-black tracking-tighter">{cursosEjemplo.length} Inscritas</span>
                              </div>
                            </div>

                            <div className="bg-white/5 backdrop-blur-md rounded-2xl p-4 border border-white/10 flex items-center gap-3.5 hover:bg-white/10 transition-colors">
                              <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center text-blue-300">
                                <Clock className="w-5 h-5" />
                              </div>
                              <div>
                                <span className="block text-[10px] font-black uppercase text-slate-400 tracking-wider">Fecha de Hoy</span>
                                <span className="text-xs font-black uppercase tracking-wider italic text-blue-200">
                                  {new Date().toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </Motion.div>

                      <div id="seccion-clases" className="scroll-mt-24">
                        <Motion.div variants={fadeUp} custom={1} className="flex justify-between items-end mb-8 pb-4 border-b-2 border-vinotinto-800/20">
                          <div>
                            <h2 className="text-4xl font-black text-gray-900 tracking-tighter uppercase italic font-display">Mis Clases</h2>
                            <div className="w-20 h-1.5 bg-vinotinto-800 mt-2 rounded-full"></div>
                          </div>
                          <span className="text-xs font-black text-gray-400 uppercase tracking-widest">{cursosEjemplo.length} materias inscritas</span>
                        </Motion.div>

                        <Motion.div
                          layout
                          variants={staggerContainer}
                          initial="hidden"
                          animate="visible"
                          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6"
                        >
                          {loadingClases ? (
                             <div className="col-span-full py-20 text-center text-gray-400 font-bold uppercase tracking-widest text-[10px]">Cargando aulas virtuales...</div>
                          ) : classError ? (
                             <div role="alert">No se pudieron consultar tus materias. <button type="button" onClick={() => fetchClases(infoUsuario.id)}>Reintentar</button></div>
                          ) : cursosEjemplo.length === 0 ? (
                             <div className="col-span-full py-20 text-center text-gray-400 font-bold uppercase tracking-widest text-[10px]">No tienes clases asignadas todavía</div>
                          ) : cursosEjemplo.map((curso, indice) => (
                            <Motion.div key={curso.id} layout variants={fadeUp} custom={indice + 2}>
                              <TarjetaClase 
                                title={curso.titulo}
                                instructor={curso.instructor}
                                imageColor={curso.colorFondo}
                                alHacerClic={async () => {
                                  setCursoSeleccionado(curso);
                                  try {
                                    if (rol === 'student' || rol === 'estudiante' || !rol || rol === 'user') {
                                      const { data: { user } } = await supabase.auth.getUser();
                                      if (user) {
                                        await supabase.from('classroom_reports').insert({
                                          student_id: user.id,
                                          class_id: curso.id,
                                          issue_type: 'Acceso Aula',
                                          item_title: curso.titulo,
                                          description: 'Ingreso al aula virtual',
                                          status: 'resolved'
                                        });
                                      }
                                    }
                                  } catch (err) {
                                    console.error("Error al registrar acceso a aula:", err);
                                  }
                                }}
                              />
                            </Motion.div>
                          ))}
                        </Motion.div>
                      </div>
                    </div>

                    {/* COLUMNA DERECHA: SIDEBAR DE HERRAMIENTAS (3/12) */}
                    <div className="lg:col-span-3 space-y-2 sticky top-28 bg-white/30 backdrop-blur-md p-4 rounded-[2.5rem] border border-white shadow-xl">
                      <Motion.div variants={fadeUp} custom={cursosEjemplo.length + 2}>
                        <MenuTareasDropdown onSelectTarea={manejarIrATarea} usuario={infoUsuario} />
                      </Motion.div>
                      <Motion.div variants={fadeUp} custom={cursosEjemplo.length + 3}>
                        <CalendarioWidget onSelectTarea={manejarIrATarea} usuario={infoUsuario} />
                      </Motion.div>
                    </div>
                  </div>
                ) : (
                  <div className="p-20 text-center text-gray-300 font-black uppercase tracking-widest italic">Sección en mantenimiento o sin contenido asignado</div>
                )}
              </Motion.div>

            ) : (
              <div className="p-8">
                <VistaInteriorClase 
                  curso={cursoSeleccionado} 
                  volver={() => setCursoSeleccionado(null)} 
                  rol={rol}
                />
              </div>
            )}

         <SettingsPanel 
           isOpen={ajustesAbiertos} 
           onClose={() => setAjustesAbiertos(false)} 
         />
          </div>
          <PieDePagina />
        </main>
        <AIAssistantBubble rol={rol} />
      </div>
    </div>
  );
};

export default PantallaPrincipal;
