import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../../lib/supabaseClient';
import {
  Users,
  Search,
  Loader2,
  GraduationCap,
  UserCircle,
  Mail,
  Phone,
  CreditCard,
  X,
  Calendar,
  Clock,
  Activity,
} from 'lucide-react';
import { getAvatarInfo, handleAvatarError } from '../../lib/avatarHelper';

const GestorEstudiantes = ({ clase, isDarkMode = false }) => {
  const [estudiantes, setEstudiantes] = useState([]);
  const [accesosMap, setAccesosMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState('');
  const [estudiantePerfil, setEstudiantePerfil] = useState(null);

  useEffect(() => {
    const fetchEstudiantes = async () => {
      if (!clase?.id) return;
      setLoading(true);
      try {
        const [enrollRes, accessRes] = await Promise.all([
          supabase
            .from('subject_enrollments')
            .select(`
              student_id,
              enrolled_at,
              profiles:student_id (
                id,
                full_name,
                id_card,
                grade,
                grade_level,
                email,
                phone,
                parent_name,
                parent_phone,
                avatar_url
              )
            `)
            .eq('class_id', clase.id),
          supabase
            .from('student_class_access')
            .select('student_id, last_access_at, access_count')
            .eq('class_id', clase.id),
        ]);

        if (enrollRes.error) throw enrollRes.error;

        const lista = (enrollRes.data || [])
          .filter((item) => item.profiles !== null)
          .map((item) => ({
            ...item.profiles,
            enrolled_at: item.enrolled_at,
          }))
          .sort((a, b) => (a.full_name || '').localeCompare(b.full_name || ''));

        setEstudiantes(lista);

        const mapa = {};
        if (!accessRes.error && accessRes.data) {
          accessRes.data.forEach((a) => {
            mapa[a.student_id] = a;
          });
        }
        setAccesosMap(mapa);
      } catch (error) {
        console.error('Error fetching students:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchEstudiantes();
  }, [clase?.id]);

  const filtrados = estudiantes.filter((e) => {
    const q = filtro.trim().toLowerCase();
    if (!q) return true;
    return (
      (e.full_name || '').toLowerCase().includes(q) ||
      (e.id_card || '').toLowerCase().includes(q) ||
      (e.email || '').toLowerCase().includes(q)
    );
  });

  return (
    <Motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* CABECERA Y BUSCADOR */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 bg-vinotinto-800 rounded-2xl flex items-center justify-center text-white shadow-lg shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h3 className={`text-2xl font-black uppercase italic tracking-tight leading-none ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              Estudiantes Inscritos
            </h3>
            <p className={`text-[11px] font-bold uppercase tracking-widest mt-1 ${isDarkMode ? 'text-gold' : 'text-vinotinto-700'}`}>
              Total: {estudiantes.length} {estudiantes.length === 1 ? 'alumno' : 'alumnos'} en esta materia
            </p>
          </div>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Buscar por nombre o C.I..."
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            className={`w-full pl-11 pr-4 py-3 rounded-2xl border text-sm font-bold outline-none transition-all focus:border-vinotinto-800 ${
              isDarkMode
                ? 'bg-slate-900 border-slate-800 text-white placeholder:text-slate-500'
                : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 shadow-sm'
            }`}
          />
        </div>
      </div>

      {/* LISTADO DE TARJETAS */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-10 h-10 animate-spin text-vinotinto-800" />
        </div>
      ) : filtrados.length === 0 ? (
        <div className={`py-16 px-6 text-center rounded-[2.5rem] border-2 border-dashed ${
          isDarkMode ? 'bg-slate-900/40 border-slate-800 text-slate-400' : 'bg-white/60 border-slate-200 text-slate-500'
        }`}>
          <p className="font-bold italic text-sm">
            No se encontraron estudiantes para los criterios de búsqueda.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtrados.map((estudiante, i) => {
            const studentAvatar = getAvatarInfo(estudiante.avatar_url);
            const grado = estudiante.grade || estudiante.grade_level || 'Sin grado';
            const cedula = estudiante.id_card || 'No registrada';

            return (
              <Motion.div
                key={estudiante.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.03, 0.25) }}
                className={`p-5 rounded-[2rem] border transition-all hover:shadow-xl flex flex-col justify-between gap-4 group ${
                  isDarkMode
                    ? 'bg-slate-900/85 border-slate-800 hover:border-vinotinto-700/60'
                    : 'bg-white border-slate-200/80 hover:border-vinotinto-200 shadow-sm'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="relative shrink-0">
                    <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-white shadow-md bg-white group-hover:scale-105 transition-transform">
                      <img
                        src={studentAvatar.src}
                        alt={estudiante.full_name}
                        onError={handleAvatarError}
                        className={`w-full h-full ${studentAvatar.imgClass}`}
                      />
                    </div>
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <h4 className={`text-base font-black uppercase italic tracking-tight leading-snug line-clamp-2 ${
                      isDarkMode ? 'text-white' : 'text-slate-900'
                    }`}>
                      {estudiante.full_name || 'Estudiante'}
                    </h4>

                    <div className="flex flex-col gap-1">
                      <span className={`text-xs font-extrabold tracking-wide ${
                        isDarkMode ? 'text-slate-300' : 'text-slate-600'
                      }`}>
                        <span className="text-vinotinto-700 dark:text-gold font-black">C.I:</span> {cedula}
                      </span>

                      <span className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider w-fit px-2.5 py-0.5 rounded-full ${
                        isDarkMode
                          ? 'bg-vinotinto-900/40 text-gold border border-vinotinto-700/30'
                          : 'bg-vinotinto-50 text-vinotinto-800 border border-vinotinto-100'
                      }`}>
                        <GraduationCap className="w-3 h-3" /> {grado}
                      </span>
                    </div>
                  </div>
                </div>

                <div className={`pt-3.5 border-t flex items-center justify-between gap-2 ${
                  isDarkMode ? 'border-slate-800' : 'border-slate-100'
                }`}>
                  <span className="text-[11px] font-semibold text-slate-400 truncate">
                    {estudiante.email || 'Sin correo'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setEstudiantePerfil(estudiante)}
                    className="px-4 py-2 rounded-xl bg-vinotinto-800 hover:bg-vinotinto-900 text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 transition-all active:scale-95 shrink-0 shadow-sm"
                  >
                    <UserCircle className="w-3.5 h-3.5" /> Ver Perfil
                  </button>
                </div>
              </Motion.div>
            );
          })}
        </div>
      )}

      {/* MODAL DE PERFIL COMPLETO DEL ESTUDIANTE */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {estudiantePerfil && (
              <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
                <Motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setEstudiantePerfil(null)}
                  className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm"
                />

                <Motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: 16 }}
                  className={`relative w-full max-w-lg rounded-[2.5rem] border overflow-hidden shadow-2xl ${
                    isDarkMode
                      ? 'bg-[#0d0e12] border-white/10 text-slate-100'
                      : 'bg-white border-slate-200 text-slate-900'
                  }`}
                >
                  {/* PORTADA DEL MODAL */}
                  <div className="h-24 bg-gradient-to-r from-vinotinto-900 via-vinotinto-800 to-rose-950 px-6 py-4 flex justify-between items-start">
                    <span className="text-[10px] font-black uppercase tracking-widest text-white/90 bg-black/25 px-3 py-1 rounded-full border border-white/15">
                      Perfil del Estudiante
                    </span>
                    <button
                      type="button"
                      onClick={() => setEstudiantePerfil(null)}
                      aria-label="Cerrar perfil"
                      className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* CONTENIDO */}
                  <div className="px-6 pb-7">
                    <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 -mt-12 mb-6 text-center sm:text-left">
                      {(() => {
                        const av = getAvatarInfo(estudiantePerfil.avatar_url);
                        return (
                          <div className="w-24 h-24 rounded-full ring-4 ring-white shadow-xl overflow-hidden bg-white shrink-0">
                            <img
                              src={av.src}
                              alt={estudiantePerfil.full_name}
                              onError={handleAvatarError}
                              className={`w-full h-full ${av.imgClass}`}
                            />
                          </div>
                        );
                      })()}
                      <div className="pb-1 min-w-0">
                        <h3 className="text-xl font-black uppercase italic tracking-tight leading-tight">
                          {estudiantePerfil.full_name}
                        </h3>
                        <p className={`text-xs font-black uppercase tracking-widest mt-1 ${isDarkMode ? 'text-gold' : 'text-vinotinto-800'}`}>
                          {estudiantePerfil.grade || estudiantePerfil.grade_level || 'Grado no asignado'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className={`p-3.5 rounded-2xl border ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-100'}`}>
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                          <CreditCard className="w-3 h-3" /> Cédula de Identidad
                        </span>
                        <p className="text-sm font-black mt-1">
                          C.I: {estudiantePerfil.id_card || 'No registrada'}
                        </p>
                      </div>

                      <div className={`p-3.5 rounded-2xl border ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-100'}`}>
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                          <Phone className="w-3 h-3" /> Teléfono
                        </span>
                        <p className="text-sm font-bold mt-1">
                          {estudiantePerfil.phone || 'No registrado'}
                        </p>
                      </div>

                      <div className={`p-3.5 rounded-2xl border sm:col-span-2 ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-100'}`}>
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                          <Mail className="w-3 h-3" /> Correo Electrónico
                        </span>
                        <p className="text-sm font-bold mt-1 break-all">
                          {estudiantePerfil.email || 'No registrado'}
                        </p>
                      </div>

                      {(estudiantePerfil.parent_name || estudiantePerfil.parent_phone) && (
                        <div className={`p-3.5 rounded-2xl border sm:col-span-2 ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-100'}`}>
                          <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                            <Users className="w-3 h-3" /> Representante
                          </span>
                          <p className="text-sm font-bold mt-1">
                            {estudiantePerfil.parent_name || 'Sin nombre'}
                            {estudiantePerfil.parent_phone ? ` • ${estudiantePerfil.parent_phone}` : ''}
                          </p>
                        </div>
                      )}

                      {/* RESUMEN DE ACTIVIDAD EN ESTA MATERIA */}
                      <div className={`p-3.5 rounded-2xl border sm:col-span-2 flex flex-wrap items-center justify-between gap-2 ${
                        isDarkMode ? 'bg-vinotinto-950/30 border-vinotinto-800/30' : 'bg-vinotinto-50/60 border-vinotinto-100'
                      }`}>
                        <div className="flex items-center gap-2">
                          <Activity className="w-4 h-4 text-vinotinto-700 dark:text-gold" />
                          <span className="text-xs font-black">
                            {accesosMap[estudiantePerfil.id]
                              ? `${accesosMap[estudiantePerfil.id].access_count} ingresos a esta materia`
                              : 'Sin ingresos registrados en esta materia'}
                          </span>
                        </div>
                        {accesosMap[estudiantePerfil.id]?.last_access_at ? (
                          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Último: {new Date(accesosMap[estudiantePerfil.id].last_access_at).toLocaleDateString('es-VE')}
                          </span>
                        ) : estudiantePerfil.enrolled_at ? (
                          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            Inscrito: {new Date(estudiantePerfil.enrolled_at).toLocaleDateString('es-VE')}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setEstudiantePerfil(null)}
                      className="mt-6 w-full py-3.5 rounded-2xl bg-vinotinto-800 hover:bg-vinotinto-900 text-white text-xs font-black uppercase tracking-widest shadow-lg transition-all"
                    >
                      Cerrar Perfil
                    </button>
                  </div>
                </Motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </Motion.div>
  );
};

export default GestorEstudiantes;
