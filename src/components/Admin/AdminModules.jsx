import Admissions from './Admissions';
import React, { useState } from 'react';
import { Activity, Edit2, Eye, Users } from 'lucide-react';
import { getAvatarInfo } from '../../lib/avatarHelper';
import GestionUsuarios from './GestionUsuarios';
import GestionContenido from './GestionContenido';
import CentroMensajes from './CentroMensajes';
import GestionClases from './GestionClases';
import GestorInscripciones from '../Profesor/GestorInscripciones';
import GestionPerfil from '../Dashboard/GestionPerfil';
import GestionBienestar from './GestionBienestar';

import GestionCalificaciones from '../Dashboard/GestionCalificaciones';
import VistaInteriorClase from '../Dashboard/VistaInteriorClase';
import GestorMateriales from '../Profesor/GestorMateriales';
import GestorEstudiantes from '../Profesor/GestorEstudiantes';
import SeguimientoEstudiantes from '../Profesor/SeguimientoEstudiantes';
import GestionFinanzas from './GestionFinanzas';
import GestionInventario from './GestionInventario';
import GestionBecas from './GestionBecas';


export default function AdminModules({openRequests,seccionActiva, setSeccionActiva, infoUsuario, setInfoUsuario, isDarkMode, rol}) {
  const [admissions,setAdmissions]=useState(false);
  const [claseAuditada, setClaseAuditada] = useState(null);
  const [tabAulaAdmin, setTabAulaAdmin] = useState('ver');
  return <div className="adm-module" data-module={seccionActiva}>
    {seccionActiva === 'usuarios' && (
      <>
        <GestionUsuarios openRequests={openRequests} isDarkMode={isDarkMode} />
      </>
    )}

    {(seccionActiva === 'blog' || seccionActiva === 'noticias') && (
      <>
        <GestionContenido initialTab="news" tabsFilter="news" isDarkMode={isDarkMode} />
      </>
    )}

    {seccionActiva === 'apoyo' && (
      <>
        <CentroMensajes isDarkMode={isDarkMode} />
      </>
    )}

    {seccionActiva === 'inscripciones' && (
      <>
         <h1 className="adm-module-heading">Inscripciones</h1>
         <div className="adm-actions mb-5">
           <button aria-pressed={!admissions} className={admissions?'adm-secondary':'adm-primary'} onClick={()=>setAdmissions(false)}>Inscripciones</button>
           <button aria-pressed={admissions} className={admissions?'adm-primary':'adm-secondary'} onClick={()=>setAdmissions(true)}>Consultas de admisión</button>
         </div>
         {admissions?<Admissions/>:<GestorInscripciones isDarkMode={isDarkMode} />}
      </>
    )}

    {seccionActiva === 'clases' && (
      <>
         {claseAuditada ? (
           <div className="animate-fade-in space-y-6">
             {/* BARRA DE CONTROL ADMINISTRATIVA DEL AULA VIRTUAL */}
             <div className={`p-6 rounded-[2.2rem] border shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5 ${tabAulaAdmin === 'editar' ? 'bg-gradient-to-r from-amber-950 via-vinotinto-900 to-slate-900 border-amber-500/40 text-white' : 'bg-gradient-to-r from-vinotinto-900 via-vinotinto-800 to-slate-900 border-white/15 text-white'}`}>
                <div className="flex items-center gap-4 min-w-0">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${tabAulaAdmin === 'editar' ? 'bg-amber-500/20 border-amber-400/40 text-amber-300' : 'bg-white/15 border-white/20 text-gold'}`}>
                    {tabAulaAdmin === 'editar' ? <Edit2 size={22} /> : tabAulaAdmin === 'estudiantes' ? <Users size={22} /> : tabAulaAdmin === 'seguimiento' ? <Activity size={22} /> : <Eye size={22} />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full border ${tabAulaAdmin === 'editar' ? 'bg-amber-500/20 text-amber-300 border-amber-400/40' : 'bg-white/10 text-gold border-white/15'}`}>
                        {tabAulaAdmin === 'editar' ? 'Modo Edición Activo' : tabAulaAdmin === 'estudiantes' ? 'Matrícula del Aula' : tabAulaAdmin === 'seguimiento' ? 'Seguimiento de Estudiantes' : 'Vista y Auditoría del Aula'}
                      </span>
                      <span className="text-[10px] font-bold text-white/70">
                        Prof. {(claseAuditada.profiles?.full_name || 'Sin asignar').replace(/^prof\.?\s+/i, '')} • {claseAuditada.enrolledStudents?.length || 0} Alumnos
                      </span>
                    </div>
                    <h3 className="text-xl md:text-2xl font-black uppercase italic tracking-tight truncate">{claseAuditada.title}</h3>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {/* BOTÓN PRINCIPAL: ACTIVAR / DESACTIVAR MODO EDICIÓN DE CONTENIDO */}
                  <button
                    type="button"
                    onClick={() => setTabAulaAdmin(tabAulaAdmin === 'editar' ? 'ver' : 'editar')}
                    className={`px-5 py-3 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all shadow-lg active:scale-95 flex items-center gap-2 ${
                      tabAulaAdmin === 'editar'
                        ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                        : 'bg-gold hover:bg-yellow-400 text-slate-950'
                    }`}
                  >
                    {tabAulaAdmin === 'editar' ? (
                      <><Eye size={15} /> Volver a Vista Aula</>
                    ) : (
                      <><Edit2 size={15} /> Activar Modo Edición</>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setTabAulaAdmin(tabAulaAdmin === 'seguimiento' ? 'ver' : 'seguimiento')}
                    className={`px-4 py-3 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all border flex items-center gap-2 ${
                      tabAulaAdmin === 'seguimiento'
                        ? 'bg-emerald-500 text-white border-emerald-400 shadow-lg'
                        : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                    }`}
                  >
                    <Activity size={15} /> Seguimiento Estudiantes
                  </button>

                  <button
                    type="button"
                    onClick={() => setTabAulaAdmin(tabAulaAdmin === 'estudiantes' ? 'ver' : 'estudiantes')}
                    className={`px-4 py-3 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all border flex items-center gap-2 ${
                      tabAulaAdmin === 'estudiantes'
                        ? 'bg-white text-vinotinto-900 border-white shadow-lg'
                        : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                    }`}
                  >
                    <Users size={15} /> Estudiantes ({claseAuditada.enrolledStudents?.length || 0})
                  </button>

                  <button
                    type="button"
                    onClick={() => { setClaseAuditada(null); setTabAulaAdmin('ver'); }}
                    className="px-5 py-3 bg-white/10 hover:bg-white text-white hover:text-vinotinto-900 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all border border-white/20 active:scale-95"
                  >
                    Volver a Materias
                  </button>
                </div>
             </div>

             {tabAulaAdmin === 'editar' ? (
               <GestorMateriales
                 key={`edit-${claseAuditada.id}`}
                 clase={claseAuditada}
                 isDarkMode={isDarkMode}
               />
             ) : tabAulaAdmin === 'seguimiento' ? (
               <SeguimientoEstudiantes
                 key={`track-${claseAuditada.id}`}
                 clase={claseAuditada}
                 isDarkMode={isDarkMode}
               />
             ) : tabAulaAdmin === 'estudiantes' ? (
               <GestorEstudiantes
                 key={`students-${claseAuditada.id}`}
                 clase={claseAuditada}
                 isDarkMode={isDarkMode}
               />
             ) : (
               <VistaInteriorClase
                 key={`view-${claseAuditada.id}`}
                 curso={claseAuditada}
                 volver={() => { setClaseAuditada(null); setTabAulaAdmin('ver'); }}
                 isDarkMode={isDarkMode}
                 rol="admin"
                 ocultarVolver={true}
               />
             )}
           </div>
         ) : (
           <GestionClases
             isDarkMode={isDarkMode}
             onAuditClass={(cls, initialMode = 'ver') => {
               setClaseAuditada(cls);
               setTabAulaAdmin(initialMode);
             }}
           />
         )}
      </>
    )}

     {seccionActiva === 'bienestar' && (
      <>
         <GestionBienestar isDarkMode={isDarkMode} />
      </>
    )}

    {seccionActiva === 'boletin' && (
      <>
         <h1 className="adm-module-heading">Calificaciones</h1>
         <GestionCalificaciones rol="admin" isDarkMode={isDarkMode} />
      </>
    )}



    {seccionActiva === 'vlog' && (
      <>
         <GestionContenido initialTab="vlog" tabsFilter="vlog" isDarkMode={isDarkMode} />
      </>
    )}

    {seccionActiva === 'perfil' && (
      <>
         <h1 className="adm-module-heading">Mi perfil</h1>
         <GestionPerfil
           infoUsuario={infoUsuario}
           rol={rol}
           isDarkMode={isDarkMode}
           onVolver={() => setSeccionActiva('dashboard')}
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
      </>
    )}

    {seccionActiva === 'finanzas' && (
      <>
         <GestionFinanzas isDarkMode={isDarkMode} />
      </>
    )}

    {seccionActiva === 'inventario' && (
      <>
         <GestionInventario isDarkMode={isDarkMode} />
      </>
    )}

    {seccionActiva === 'becas' && (
      <>
         <GestionBecas isDarkMode={isDarkMode} />
      </>
    )}
  </div>;
}
