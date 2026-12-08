import React, { useState, useEffect } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Calendar as CalendarIcon, Sparkles, BookOpen, Clock } from 'lucide-react';
import TarjetaClase from '../Dashboard/TarjetaClase';
import CalendarioEscolar from '../Dashboard/CalendarioEscolar';
import { supabase } from '../../lib/supabaseClient';
import { getAvatarInfo, handleAvatarError } from '../../lib/avatarHelper';

/**
 * COMPONENTE: ResumenProfesor (Modernizado)
 * --------------------------------------------------------
 * Vista de inicio del profesor con estética unificada.
 */
const ResumenProfesor = ({ misClases, onIrAClase, nombreProfesor, avatarUrl, onIrPerfil }) => {

  const [calendarioAbierto, setCalendarioAbierto] = useState(false);

  return (
    <div className="space-y-8 animate-fade-in relative z-10">
      
      {/* BANNER DE BIENVENIDA PREMIUM */}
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
              const teacherAvatar = getAvatarInfo(avatarUrl);
              return (
                <button
                  type="button"
                  onClick={() => onIrPerfil && onIrPerfil()}
                  title="Ver mi perfil docente"
                  className="relative group shrink-0"
                >
                  <div className="w-20 h-20 md:w-24 md:h-24 rounded-full overflow-hidden border-4 border-gold/80 bg-white shadow-2xl group-hover:scale-105 transition-transform">
                    <img
                      src={teacherAvatar.src}
                      alt={nombreProfesor || 'Docente'}
                      onError={handleAvatarError}
                      className={`w-full h-full ${teacherAvatar.imgClass}`}
                    />
                  </div>
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-full bg-gold text-vinotinto-950 text-[8px] font-black uppercase tracking-widest shadow-md">
                    Mi Perfil
                  </span>
                </button>
              );
            })()}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="bg-gold/20 text-gold px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-gold/30 flex items-center gap-1.5 animate-pulse">
                  <Sparkles className="w-3 h-3 text-gold" /> Panel de Control Docente
                </span>
              </div>
              <h1 className="text-3xl md:text-5xl font-display font-black tracking-tighter uppercase italic leading-none">
                ¡Bienvenido, <span className="bg-gradient-to-r from-gold via-yellow-200 to-white bg-clip-text text-transparent">{nombreProfesor}</span>! 🎓
              </h1>
              <p className="text-sm text-slate-300 max-w-xl font-medium tracking-wide">
                Es un excelente día para inspirar a tus estudiantes. Tu aula virtual se encuentra lista y configurada para la jornada académica de hoy.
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
                <span className="text-lg font-black tracking-tighter">{misClases.length} Activas</span>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        
        {/* COLUMNA IZQUIERDA: MATERIAS */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center gap-4">
            <h3 className="text-xl font-black text-gray-900 uppercase italic tracking-tighter">Mis Materias</h3>
            <div className="flex-1 h-px bg-gradient-to-r from-gray-200 to-transparent"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {misClases.map(clase => (
              <TarjetaClase 
                key={clase.id}
                title={clase.titulo}
                instructor="Tú eres el docente"
                imageColor={clase.colorFondo}
                alHacerClic={() => onIrAClase(clase, 'materiales')}
                esProfesor={true}
                alumnos={clase.alumnos}
              />
            ))}
          </div>
        </div>

        {/* COLUMNA DERECHA: CALENDARIO DINÁMICO */}
        <div className="lg:col-span-4 sticky top-8">
          <div className={`transition-all duration-500 ease-in-out bg-white/40 backdrop-blur-3xl rounded-[2rem] border border-white/50 shadow-xl overflow-hidden`}>
            <button 
                onClick={() => setCalendarioAbierto(!calendarioAbierto)}
                className={`w-full p-4 flex items-center justify-between transition-colors group ${calendarioAbierto ? 'bg-vinotinto-800 text-white' : 'hover:bg-vinotinto-50 text-gray-700'}`}
            >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-xl transition-all ${calendarioAbierto ? 'bg-white/10' : 'bg-vinotinto-100 text-vinotinto-800 group-hover:scale-110'}`}>
                    <CalendarIcon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-black uppercase tracking-widest italic">Calendario</span>
                </div>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-transform duration-500 ${calendarioAbierto ? 'rotate-180 bg-white/10' : 'bg-gray-100 text-gray-400'}`}>
                  <ChevronDown className="w-3 h-3" />
                </div>
            </button>

            <AnimatePresence>
              {calendarioAbierto && (
                <Motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="p-4 border-t border-gray-100 bg-white/80">
                      <CalendarioEscolar />
                  </div>
                </Motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

      </div>

    </div>
  );
};

export default ResumenProfesor;
