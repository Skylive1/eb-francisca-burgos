import React, { useState, useEffect } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { 
  BookOpen, Plus, Trash2, Edit2, User, Users, Save, X, Loader2, 
  Check, ChevronDown, ChevronUp, Eye, RefreshCw, Search, ArrowRight,
  FileText, ClipboardCheck, Layers, CheckSquare
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { logAuditEvent } from '../../lib/auditService';

const COLOR_OPTIONS = [
  { id: 'bg-blue-200', label: 'Azul', dot: 'bg-blue-500' },
  { id: 'bg-emerald-200', label: 'Esmeralda', dot: 'bg-emerald-500' },
  { id: 'bg-amber-200', label: 'Ámbar', dot: 'bg-amber-500' },
  { id: 'bg-rose-200', label: 'Rosa', dot: 'bg-rose-500' },
  { id: 'bg-purple-200', label: 'Morado', dot: 'bg-purple-500' },
  { id: 'bg-indigo-200', label: 'Índigo', dot: 'bg-indigo-500' },
  { id: 'bg-teal-200', label: 'Turquesa', dot: 'bg-teal-500' },
];

const formatGradeLabel = (raw) => {
  if (!raw) return 'S/G';
  const str = String(raw).trim();
  if (/año|grado/i.test(str)) return str;
  return `${str}° AÑO`;
};

const GestionClases = ({ isDarkMode, onAuditClass }) => {
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [expandedStudents, setExpandedStudents] = useState(null);
  const [showReorganize, setShowReorganize] = useState(false);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [selectedTeacherForReorg, setSelectedTeacherForReorg] = useState(null);
  const [classSearch, setClassSearch] = useState('');
  const [teacherFilter, setTeacherFilter] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    instructor_id: '',
    description: '',
    color_bg: 'bg-blue-200',
    selectedStudents: []
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const [loadError,setLoadError] = useState(false);
  const fetchData = async () => {
    setLoadError(false);
    setLoading(true);
    try {
      const results = await Promise.all([
        supabase.from('classes').select('*, profiles!classes_instructor_id_fkey(full_name)').order('title'),
        supabase.from('profiles').select('id, full_name').eq('role', 'teacher').order('full_name'),
        supabase.from('profiles').select('id, full_name, id_card, grade, grade_level').eq('role', 'student').order('full_name'),
        supabase.from('subject_enrollments').select('class_id, student_id, profiles(full_name, grade, grade_level)'),
        supabase.from('lessons').select('id, class_id'),
        supabase.from('materials').select('id, lesson_id'),
        supabase.from('tasks').select('id, class_id')
      ]);

      const failed = results.find(result => result.error);
      if (failed) throw failed.error;
      const [
        { data: classesData },
        { data: teachersData },
        { data: studentsData },
        { data: enrollmentsData },
        { data: lessonsData },
        { data: materialsData },
        { data: tasksData }
      ] = results;
      const lessonToClass = {};
      (lessonsData || []).forEach(l => { lessonToClass[l.id] = l.class_id; });

      const classesWithStudents = (classesData || []).map(cls => {
        const classLessons = (lessonsData || []).filter(l => l.class_id === cls.id);
        const classMaterials = (materialsData || []).filter(m => lessonToClass[m.lesson_id] === cls.id);
        const classTasks = (tasksData || []).filter(t => t.class_id === cls.id);

        return {
          ...cls,
          lessonsCount: classLessons.length,
          materialsCount: classMaterials.length,
          tasksCount: classTasks.length,
          enrolledStudents: (enrollmentsData || []).filter(e => e.class_id === cls.id).map(e => ({
            id: e.student_id,
            full_name: e.profiles?.full_name,
            grade: e.profiles?.grade || e.profiles?.grade_level
          }))
        };
      });

      setClasses(classesWithStudents);
      setTeachers(teachersData || []);
      setStudents((studentsData || []).map(s => ({ ...s, grade: s.grade || s.grade_level || '' })));
    } catch (error) { setLoadError(true); console.error(error); } finally { setLoading(false); }
  };

  const handleDeleteClass = async (cls) => {
    if (!window.confirm(`¿Eliminar la materia "${cls.title}" y sus datos asociados?`)) return;
    try {
      const { error } = await supabase.from('classes').delete().eq('id', cls.id);
      if (error) throw error;
      await logAuditEvent({
        action: 'eliminar_materia',
        entity: 'classes',
        entityId: cls.id,
        details: `Eliminó la materia "${cls.title}"`,
      });
      fetchData();
    } catch (err) {
      alert('No se pudo eliminar la materia: ' + err.message);
    }
  };

  const filteredModalStudents = students.filter(s => {
    const matchSearch = !searchTerm || s.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) || s.id_card?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchGrade = !gradeFilter || s.grade?.toString().includes(gradeFilter);
    return matchSearch && matchGrade;
  });

  const selectAllFilteredStudents = () => {
    const visibleIds = filteredModalStudents.map(s => s.id);
    setFormData(prev => ({
      ...prev,
      selectedStudents: Array.from(new Set([...prev.selectedStudents, ...visibleIds]))
    }));
  };

  const clearSelectedStudents = () => {
    setFormData(prev => ({ ...prev, selectedStudents: [] }));
  };

  const filteredClasses = classes.filter(cls => {
    const q = classSearch.trim().toLowerCase();
    const matchSearch = !q || cls.title?.toLowerCase().includes(q) || cls.profiles?.full_name?.toLowerCase().includes(q) || cls.description?.toLowerCase().includes(q);
    const matchTeacher = !teacherFilter || cls.instructor_id === teacherFilter;
    return matchSearch && matchTeacher;
  });

  const handleEdit = (cls) => {
    setEditingClass(cls);
    setFormData({
      title: cls.title,
      instructor_id: cls.instructor_id,
      description: cls.description || '',
      color_bg: cls.color_bg,
      selectedStudents: cls.enrolledStudents.map(s => s.id)
    });
    setShowModal(true);
  };

  const toggleStudent = (studentId) => {
    setFormData(prev => ({
      ...prev,
      selectedStudents: prev.selectedStudents.includes(studentId)
        ? prev.selectedStudents.filter(id => id !== studentId)
        : [...prev.selectedStudents, studentId]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.instructor_id) return alert("Debes seleccionar un docente");
    
    setSaving(true);
    try {
      let classId = editingClass?.id;
      const classPayload = { 
        title: formData.title, 
        instructor_id: formData.instructor_id, 
        description: formData.description, 
        color_bg: formData.color_bg 
      };

      if (editingClass) {
        // 1. Actualizar datos de la materia
        const { error: updateError } = await supabase.from('classes').update(classPayload).eq('id', classId);
        if (updateError) throw updateError;

        // 2. Limpiar inscripciones previas para re-inscribir (Wipe and Replace)
        const { error: deleteError } = await supabase.from('subject_enrollments').delete().eq('class_id', classId);
        if (deleteError) throw deleteError;
      } else {
        // 1. Crear nueva materia
        const { data: newClass, error: insertError } = await supabase.from('classes').insert([classPayload]).select().single();
        if (insertError) throw insertError;
        if (!newClass) throw new Error("No se pudo crear la materia");
        classId = newClass.id;
      }
      
      // 3. Registrar nuevas inscripciones si hay estudiantes seleccionados
      if (formData.selectedStudents.length > 0) {
        const enrollments = formData.selectedStudents.map(sId => ({ 
          student_id: sId, 
          class_id: classId 
        }));
        
        const { error: enrollError } = await supabase.from('subject_enrollments').insert(enrollments);
        if (enrollError) throw enrollError;
      }

      await logAuditEvent({
        action: editingClass ? 'editar_materia' : 'crear_materia',
        entity: 'classes',
        entityId: classId,
        details: `${editingClass ? 'Actualizó' : 'Creó'} materia "${formData.title}" con ${formData.selectedStudents.length} estudiante(s)`,
      });

      setShowModal(false);
      // Limpiar filtros al cerrar
      setSearchTerm('');
      setGradeFilter('');
      fetchData();
      alert(editingClass ? "Materia actualizada con éxito" : "Materia registrada con éxito");
    } catch (error) { 
      console.error("Error en handleSubmit:", error);
      alert("Error: " + (error.message || "Ocurrió un error inesperado al guardar")); 
    } finally { 
      setSaving(false); 
    }
  };

  return (
    <div className="space-y-8">
      {loadError && <p role="alert">No se pudo actualizar el listado de materias. <button type="button" onClick={fetchData}>Reintentar</button></p>}
      {/* HEADER BANNER */}
      <div className={`flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b gap-4 ${isDarkMode ? 'border-white/5' : 'border-gray-200'}`}>
        <div>
          <span className={`text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-full border ${isDarkMode ? 'bg-vinotinto-900/30 text-gold border-vinotinto-700/30' : 'bg-vinotinto-50 text-vinotinto-800 border-vinotinto-100'}`}>
            Plan Académico
          </span>
          <h2 className={`text-3xl font-display font-black tracking-tight uppercase italic mt-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            Configuración de Clases & Materias
          </h2>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => setShowReorganize(true)}
            className={`px-4 py-2.5 rounded-full font-display font-black text-xs uppercase tracking-wider transition-all flex items-center gap-2 border ${
              isDarkMode
                ? 'bg-white/5 border-white/10 text-white hover:bg-white/10'
                : 'bg-white border-gray-200 text-slate-800 hover:bg-gray-50 shadow-sm'
            }`}
          >
            <RefreshCw size={14} /> Reorganizar Cargas
          </button>
          <button
            onClick={() => { setEditingClass(null); setFormData({ title: '', instructor_id: '', description: '', color_bg: 'bg-blue-200', selectedStudents: [] }); setShowModal(true); }}
            className="px-5 py-2.5 bg-vinotinto-800 text-white rounded-full font-display font-black uppercase tracking-wider text-xs shadow-lg shadow-vinotinto-900/30 hover:bg-vinotinto-900 hover:scale-105 transition-all flex items-center gap-2"
          >
            <Plus size={16} /> Crear Materia
          </button>
        </div>
      </div>

      {/* BARRA DE BÚSQUEDA Y FILTRO DE AULAS */}
      <div className={`p-4 rounded-[1.8rem] border flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 ${isDarkMode ? 'bg-[#0d0e12] border-white/10' : 'bg-white border-slate-100 shadow-sm'}`}>
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            type="text"
            placeholder="Buscar materia o docente..."
            value={classSearch}
            onChange={(e) => setClassSearch(e.target.value)}
            className={`w-full pl-11 pr-4 py-3 rounded-2xl text-xs font-bold outline-none border transition-all ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white focus:border-gold' : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-vinotinto-800'}`}
          />
        </div>
        <div className="flex items-center gap-3">
          <select
            value={teacherFilter}
            onChange={(e) => setTeacherFilter(e.target.value)}
            className={`px-4 py-3 rounded-2xl text-xs font-bold outline-none border transition-all ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white focus:border-gold' : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-vinotinto-800'}`}
          >
            <option value="">Todos los docentes ({teachers.length})</option>
            {teachers.map(t => (
              <option key={t.id} value={t.id}>{t.full_name}</option>
            ))}
          </select>
          <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-2 rounded-xl shrink-0 ${isDarkMode ? 'bg-white/5 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
            {filteredClasses.length} {filteredClasses.length === 1 ? 'Aula' : 'Aulas'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full py-40 flex flex-col items-center">
            <Loader2 className="w-12 h-12 animate-spin text-gold mb-4" />
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">Sincronizando Aula...</span>
          </div>
        ) : filteredClasses.length === 0 ? (
          <div className={`col-span-full py-20 text-center rounded-[2.2rem] border-2 border-dashed ${isDarkMode ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-400'}`}>
            <BookOpen size={40} className="mx-auto mb-3 opacity-30" />
            <p className="text-xs font-black uppercase tracking-widest">No se encontraron materias con ese filtro</p>
          </div>
        ) : filteredClasses.map(cls => (
          <Motion.div 
            key={cls.id} layout
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className={`group relative overflow-hidden rounded-[2.2rem] border p-7 transition-all duration-300 shadow-xl flex flex-col justify-between ${
              isDarkMode ? 'bg-[#0d0e12] border-white/10 hover:border-vinotinto-600/40' : 'bg-white border-slate-100 hover:border-vinotinto-100 hover:shadow-2xl'
            }`}
          >
            <div>
              <div className="flex justify-between items-start mb-5">
                <div className={`w-14 h-14 ${cls.color_bg || 'bg-blue-200'} rounded-[1.3rem] flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-500`}>
                   <BookOpen className="text-slate-900 w-7 h-7" />
                </div>
                <div className="flex gap-1.5">
                   <button onClick={() => handleEdit(cls)} title="Configurar materia y alumnos" className={`p-2.5 rounded-xl transition-all ${isDarkMode ? 'bg-slate-800 text-slate-300 hover:bg-gold hover:text-slate-900' : 'bg-slate-100 text-slate-500 hover:bg-gold hover:text-white'}`}><Edit2 size={15} /></button>
                   <button onClick={() => handleDeleteClass(cls)} title="Eliminar materia" className={`p-2.5 rounded-xl transition-all ${isDarkMode ? 'bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white' : 'bg-red-50 text-red-500 hover:bg-red-500 hover:text-white'}`}><Trash2 size={15} /></button>
                </div>
              </div>

              <h4 className={`text-2xl font-black uppercase mb-2 tracking-tighter italic leading-tight transition-colors ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>{cls.title}</h4>
              {cls.description && (
                <p className={`text-xs font-medium mb-4 line-clamp-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>{cls.description}</p>
              )}

              {/* MÉTRICAS REALES DE CONTENIDO DEL AULA */}
              <div className="flex flex-wrap items-center gap-1.5 mb-5">
                {cls.lessonsCount > 0 ? (
                  <>
                    <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg flex items-center gap-1 ${isDarkMode ? 'bg-blue-500/15 text-blue-300' : 'bg-blue-50 text-blue-700'}`}>
                      <Layers size={11} /> {cls.lessonsCount} {cls.lessonsCount === 1 ? 'Tema' : 'Temas'}
                    </span>
                    <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg flex items-center gap-1 ${isDarkMode ? 'bg-emerald-500/15 text-emerald-300' : 'bg-emerald-50 text-emerald-700'}`}>
                      <FileText size={11} /> {cls.materialsCount} Mat.
                    </span>
                    <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg flex items-center gap-1 ${isDarkMode ? 'bg-rose-500/15 text-rose-300' : 'bg-rose-50 text-rose-700'}`}>
                      <ClipboardCheck size={11} /> {cls.tasksCount} {cls.tasksCount === 1 ? 'Eval.' : 'Evals.'}
                    </span>
                  </>
                ) : (
                  <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg ${isDarkMode ? 'bg-amber-500/15 text-amber-300' : 'bg-amber-50 text-amber-700'}`}>
                    Sin contenido publicado aún
                  </span>
                )}
              </div>

              <div className="space-y-3">
                <div className={`flex items-center gap-4 p-4 rounded-2xl transition-colors ${isDarkMode ? 'bg-slate-800/50' : 'bg-slate-50'}`}>
                   <div className="w-9 h-9 rounded-full bg-vinotinto-500/15 flex items-center justify-center text-vinotinto-500 shrink-0"><User size={18} /></div>
                   <div className="min-w-0">
                      <p className={`text-[9px] font-black uppercase tracking-widest leading-none mb-1 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Docente Titular</p>
                      <p className={`text-sm font-bold leading-none truncate ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>{cls.profiles?.full_name || 'Sin asignar'}</p>
                   </div>
                </div>

                {/* ACCIONES DIRECTAS DE AULA VIRTUAL */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onAuditClass(cls, 'ver')}
                    className="py-3 px-3 rounded-2xl bg-vinotinto-800 hover:bg-vinotinto-900 text-white text-[10px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 shadow-md active:scale-95"
                  >
                    <Eye size={14} /> Ver Aula
                  </button>
                  <button
                    type="button"
                    onClick={() => onAuditClass(cls, 'editar')}
                    className={`py-3 px-3 rounded-2xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 border active:scale-95 ${
                      isDarkMode
                        ? 'bg-gold/15 border-gold/30 text-gold hover:bg-gold hover:text-slate-950'
                        : 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-500 hover:text-white'
                    }`}
                  >
                    <Edit2 size={14} /> Editar Contenido
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setExpandedStudents(expandedStudents === cls.id ? null : cls.id)}
                  className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all duration-300 ${expandedStudents === cls.id ? 'bg-gold text-slate-950 border-gold shadow-lg shadow-gold/20' : isDarkMode ? 'bg-slate-800/30 border-slate-700 text-slate-400 hover:border-slate-500' : 'bg-white border-slate-100 text-slate-500 hover:border-slate-300'}`}
                >
                   <div className="flex items-center gap-2.5">
                      <Users size={16} />
                      <span className="text-[11px] font-black uppercase tracking-widest">Alumnos ({cls.enrolledStudents?.length})</span>
                   </div>
                   {expandedStudents === cls.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>

                <AnimatePresence>
                  {expandedStudents === cls.id && (
                    <Motion.div
                      initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden space-y-2 pt-1"
                    >
                      {cls.enrolledStudents?.length > 0 ? cls.enrolledStudents.map(student => (
                        <div key={student.id} className={`flex items-center justify-between p-3.5 rounded-xl ${isDarkMode ? 'bg-slate-800/80 border border-slate-700' : 'bg-slate-50 border border-slate-100'}`}>
                           <div className="flex flex-col min-w-0 pr-2">
                              <span className={`text-[11px] font-bold uppercase truncate ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>{student.full_name}</span>
                              <span className="text-[9px] font-bold opacity-50 uppercase tracking-wider">C.I: {students.find(s => s.id === student.id)?.id_card || '---'}</span>
                           </div>
                           <span className="text-[9px] font-black px-2.5 py-1 bg-vinotinto-500/15 text-vinotinto-500 rounded-lg uppercase tracking-wider shrink-0">{formatGradeLabel(student.grade)}</span>
                        </div>
                      )) : (
                        <p className="text-[10px] font-bold text-center text-slate-400 italic py-3">Sin alumnos inscritos todavía</p>
                      )}
                    </Motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </Motion.div>
        ))}
      </div>

      {/* MODAL REFINADO */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <Motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !saving && setShowModal(false)} className="absolute inset-0 bg-slate-950/80 backdrop-blur-xl" />
            <Motion.div 
              initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }}
              className={`relative w-full max-w-4xl rounded-[3.5rem] border p-8 md:p-14 shadow-[0_0_80px_-20px_rgba(0,0,0,0.5)] flex flex-col max-h-[90vh] ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}
            >
               <form onSubmit={handleSubmit} className="space-y-10 flex flex-col h-full overflow-hidden">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className={`text-4xl font-black italic uppercase tracking-tighter ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>{editingClass ? 'Editor' : 'Nueva'} Materia</h3>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Configuración de docentes y alumnos</p>
                    </div>
                    <button type="button" onClick={() => setShowModal(false)} className="text-slate-500 hover:text-red-500 transition-colors bg-slate-100 dark:bg-slate-800 p-3 rounded-full"><X size={28} /></button>
                  </div>

                  <div className="space-y-10 overflow-y-auto pr-4 custom-scrollbar flex-1">
                    <div className="space-y-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="space-y-6">
                            <div>
                              <label className={`text-[11px] font-black uppercase tracking-widest ml-2 mb-2.5 block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Nombre de la Materia</label>
                              <input required value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} placeholder="Ej: Física General 5to Año" className={`w-full rounded-2xl px-6 py-4 text-sm font-bold transition-all outline-none border-2 focus:border-gold ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-transparent text-slate-900 shadow-sm'}`} />
                            </div>
                            <div>
                              <label className={`text-[11px] font-black uppercase tracking-widest ml-2 mb-2.5 block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Docente Titular Asignado</label>
                              <select required value={formData.instructor_id} onChange={e => setFormData({...formData, instructor_id: e.target.value})} className={`w-full rounded-2xl px-6 py-4 text-sm font-bold transition-all outline-none border-2 focus:border-gold appearance-none ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-transparent text-slate-900 shadow-sm'}`}>
                                <option value="">Seleccionar Docente...</option>
                                {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                              </select>
                            </div>
                            <div>
                              <label className={`text-[11px] font-black uppercase tracking-widest ml-2 mb-2.5 block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Descripción / Objetivo (Opcional)</label>
                              <textarea rows={2} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="Breve descripción del curso o año escolar..." className={`w-full rounded-2xl px-6 py-3.5 text-sm font-medium transition-all outline-none border-2 focus:border-gold resize-none ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-transparent text-slate-900 shadow-sm'}`} />
                            </div>
                            <div>
                              <label className={`text-[11px] font-black uppercase tracking-widest ml-2 mb-2.5 block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Color Identificador</label>
                              <div className="flex flex-wrap gap-2.5">
                                {COLOR_OPTIONS.map(c => (
                                  <button
                                    key={c.id}
                                    type="button"
                                    onClick={() => setFormData({ ...formData, color_bg: c.id })}
                                    title={c.label}
                                    className={`px-3.5 py-2 rounded-xl border-2 flex items-center gap-2 text-[10px] font-black uppercase transition-all ${
                                      formData.color_bg === c.id
                                        ? 'border-gold bg-gold/15 text-gold scale-105'
                                        : isDarkMode
                                          ? 'border-slate-700 bg-slate-800/60 text-slate-300 hover:border-slate-500'
                                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                                    }`}
                                  >
                                    <span className={`w-3.5 h-3.5 rounded-full ${c.dot}`} />
                                    {c.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                            
                            <div className={`p-5 rounded-[2rem] border-2 border-dashed ${isDarkMode ? 'border-slate-800 bg-slate-800/20' : 'border-slate-200 bg-slate-50/50'}`}>
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-3">
                                  <div className="w-11 h-11 bg-gold rounded-xl flex items-center justify-center text-slate-900 shadow-lg shadow-gold/20">
                                    <Users size={22} />
                                  </div>
                                  <div>
                                    <p className={`text-xl font-black leading-none ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{formData.selectedStudents.length}</p>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">Estudiantes inscritos</p>
                                  </div>
                                </div>
                                {formData.selectedStudents.length > 0 && (
                                  <button type="button" onClick={clearSelectedStudents} className="text-[10px] font-black uppercase tracking-wider text-rose-500 hover:underline">
                                    Quitar todos
                                  </button>
                                )}
                              </div>
                              {formData.selectedStudents.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto custom-scrollbar pt-1">
                                  {formData.selectedStudents.map(sid => {
                                    const st = students.find(x => x.id === sid);
                                    if (!st) return null;
                                    return (
                                      <span key={sid} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold ${isDarkMode ? 'bg-slate-800 text-slate-200' : 'bg-white text-slate-700 border border-slate-200'}`}>
                                        {st.full_name}
                                        <button type="button" onClick={() => toggleStudent(sid)} className="text-rose-500 hover:text-rose-400"><X size={11} /></button>
                                      </span>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col h-[520px] overflow-hidden">
                            <div className="flex items-center justify-between mb-3 px-1">
                              <label className={`text-[11px] font-black uppercase tracking-widest ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Panel de Inscripción de Estudiantes</label>
                              {filteredModalStudents.length > 0 && (
                                <button
                                  type="button"
                                  onClick={selectAllFilteredStudents}
                                  className="text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-xl bg-gold/15 text-gold border border-gold/30 hover:bg-gold hover:text-slate-950 transition-all flex items-center gap-1.5"
                                >
                                  <CheckSquare size={12} /> Seleccionar visibles ({filteredModalStudents.length})
                                </button>
                              )}
                            </div>
                            
                            {/* Filtros de Búsqueda Mejorados */}
                            <div className="flex gap-3 mb-4">
                              <input 
                                placeholder="Nombre o Cédula..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                className={`flex-1 rounded-2xl px-5 py-3.5 text-xs font-bold outline-none border-2 focus:border-gold transition-all ${isDarkMode ? 'bg-slate-950/50 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 shadow-sm'}`}
                              />
                              <select 
                                value={gradeFilter}
                                onChange={e => setGradeFilter(e.target.value)}
                                className={`w-36 rounded-2xl px-4 py-3.5 text-xs font-black uppercase tracking-tight outline-none border-2 focus:border-gold transition-all ${isDarkMode ? 'bg-slate-950/50 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 shadow-sm'}`}
                              >
                                <option value="">Todos</option>
                                <option value="1">1er Año</option>
                                <option value="2">2do Año</option>
                                <option value="3">3er Año</option>
                                <option value="4">4to Año</option>
                                <option value="5">5to Año</option>
                              </select>
                            </div>

                            <div className={`flex-1 rounded-[2rem] p-4 overflow-y-auto space-y-2.5 border-2 custom-scrollbar ${isDarkMode ? 'bg-slate-950/50 border-slate-800' : 'bg-white border-slate-100 shadow-inner'}`}>
                               {filteredModalStudents.map(s => (
                                 <div 
                                   key={s.id} onClick={() => toggleStudent(s.id)}
                                   className={`flex items-center justify-between p-4 rounded-2xl cursor-pointer transition-all border ${formData.selectedStudents.includes(s.id) ? 'bg-gold border-gold text-slate-950 font-black shadow-lg shadow-gold/20' : isDarkMode ? 'bg-slate-900/50 border-slate-800 text-slate-300 hover:border-slate-600' : 'bg-slate-50 border-transparent text-slate-600 hover:bg-white hover:border-slate-200 hover:shadow-md'}`}
                                 >
                                    <div className="flex flex-col min-w-0 pr-2">
                                       <span className="text-sm uppercase font-black tracking-tight truncate">{s.full_name}</span>
                                       <div className="flex items-center gap-2 mt-1 opacity-75">
                                          <span className="text-[10px] font-black uppercase tracking-wider">{formatGradeLabel(s.grade)}</span>
                                          <span className="w-1 h-1 rounded-full bg-current opacity-40" />
                                          <span className="text-[10px] font-bold uppercase tracking-wider">C.I: {s.id_card || '---'}</span>
                                       </div>
                                    </div>
                                    <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-all ${formData.selectedStudents.includes(s.id) ? 'bg-slate-900 text-gold' : 'bg-slate-200 dark:bg-slate-800 text-transparent'}`}>
                                      <Check size={15} />
                                    </div>
                                 </div>
                               ))}
                               {filteredModalStudents.length === 0 && (
                                 <div className="py-16 text-center opacity-40">
                                   <Users size={42} className="mx-auto mb-3" />
                                   <p className="text-xs font-black uppercase tracking-widest">No hay resultados</p>
                                 </div>
                               )}
                            </div>
                          </div>
                        </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t dark:border-slate-800">
                    <button type="submit" disabled={saving} className="w-full py-7 bg-vinotinto-600 text-white rounded-[2.5rem] font-black uppercase tracking-widest text-[13px] shadow-[0_20px_50px_-15px_rgba(59,9,20,0.6)] hover:bg-vinotinto-700 hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-4">
                      {saving ? <Loader2 className="animate-spin" /> : <Save size={24} />}
                      {editingClass ? 'Actualizar Información de Materia' : 'Finalizar Registro de Materia'}
                    </button>
                  </div>
               </form>
            </Motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL REORGANIZAR CARGAS */}
      <AnimatePresence>
        {showReorganize && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <Motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowReorganize(false)} className="absolute inset-0 bg-slate-950/90 backdrop-blur-2xl" />
            <Motion.div
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className={`relative w-full max-w-5xl h-[95vh] rounded-[4rem] border shadow-2xl flex overflow-hidden ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}
            >
              {/* Sidebar de Docentes */}
              <div className={`w-1/3 border-r flex flex-col p-8 ${isDarkMode ? 'border-slate-800 bg-slate-950/30' : 'border-slate-100 bg-slate-50/30'}`}>
                <h4 className="text-xl font-black uppercase italic tracking-tighter mb-6">Docentes</h4>
                <div className="relative mb-6">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                  <input
                    placeholder="Buscar profesor..."
                    value={teacherSearch}
                    onChange={e => setTeacherSearch(e.target.value)}
                    className={`w-full pl-12 pr-4 py-4 rounded-2xl text-xs font-bold outline-none border-2 focus:border-vinotinto-500 transition-all ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-100'}`}
                  />
                </div>
                <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                  {teachers
                    .filter(t => t.full_name?.toLowerCase().includes(teacherSearch.toLowerCase()))
                    .map(teacher => (
                    <div
                      key={teacher.id}
                      onClick={() => setSelectedTeacherForReorg(teacher)}
                      className={`p-5 rounded-3xl cursor-pointer transition-all flex items-center justify-between border-2 ${selectedTeacherForReorg?.id === teacher.id ? 'bg-vinotinto-800 border-vinotinto-800 text-white shadow-xl shadow-vinotinto-900/20' : isDarkMode ? 'bg-slate-800 border-transparent hover:border-slate-600' : 'bg-white border-transparent hover:border-slate-200'}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black ${selectedTeacherForReorg?.id === teacher.id ? 'bg-white/20' : 'bg-vinotinto-500/10 text-vinotinto-500'}`}>
                          {teacher.full_name[0]}
                        </div>
                        <span className="text-sm font-black tracking-tight truncate">{teacher.full_name}</span>
                      </div>
                      <ArrowRight size={16} className={selectedTeacherForReorg?.id === teacher.id ? 'opacity-100' : 'opacity-0'} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Contenido de Materias */}
              <div className="flex-1 flex flex-col p-12 overflow-y-auto custom-scrollbar">
                <div className="flex justify-between items-center mb-10">
                   {selectedTeacherForReorg ? (
                     <div>
                       <p className="text-[10px] font-black uppercase tracking-[0.3em] text-vinotinto-500 mb-2">Asignaciones de Docente</p>
                       <h3 className="text-3xl font-black italic uppercase tracking-tighter">{selectedTeacherForReorg.full_name}</h3>
                     </div>
                   ) : (
                     <h3 className="text-2xl font-black uppercase italic tracking-tighter opacity-20">Selecciona un docente para ver su carga</h3>
                   )}
                   <button onClick={() => setShowReorganize(false)} className="p-4 rounded-full bg-slate-100 dark:bg-slate-800 hover:text-red-500 transition-all"><X size={24} /></button>
                </div>

                {selectedTeacherForReorg && (
                  <div className="grid gap-6">
                    {classes.filter(c => c.instructor_id === selectedTeacherForReorg.id).length === 0 ? (
                      <div className="py-20 text-center opacity-30 italic">Este docente no tiene materias asignadas actualmente.</div>
                    ) : (
                      classes.filter(c => c.instructor_id === selectedTeacherForReorg.id).map(cls => (
                        <div key={cls.id} className={`p-8 rounded-[2.5rem] border-2 flex items-center justify-between transition-all ${isDarkMode ? 'bg-slate-800/40 border-slate-800 hover:bg-slate-800' : 'bg-slate-50 border-slate-100 hover:bg-white hover:shadow-xl'}`}>
                           <div className="flex items-center gap-6">
                              <div className={`w-14 h-14 ${cls.color_bg} rounded-2xl flex items-center justify-center shadow-lg`}><BookOpen className="text-slate-900" /></div>
                              <div>
                                <h4 className="text-xl font-black uppercase tracking-tighter">{cls.title}</h4>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{cls.enrolledStudents?.length || 0} Estudiantes Inscritos</p>
                              </div>
                           </div>
                           <div className="flex gap-3">
                              <button onClick={() => { setShowReorganize(false); onAuditClass(cls); }} className="p-3 bg-vinotinto-800 text-white rounded-xl shadow-lg hover:scale-105 transition-all"><Eye size={18} /></button>
                              <button onClick={() => { setShowReorganize(false); handleEdit(cls); }} className="p-3 bg-white border border-slate-200 text-slate-500 rounded-xl hover:bg-gold hover:text-white transition-all"><Edit2 size={18} /></button>
                           </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </Motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>

  );
};

export default GestionClases;
