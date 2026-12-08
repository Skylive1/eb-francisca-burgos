import React, { useState, useEffect, useMemo } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import {
  Award, Search, Plus, Edit2, Trash2, CheckCircle2, AlertTriangle,
  DollarSign, GraduationCap, ShieldCheck, Filter, X, Save, RefreshCw,
  FileText, Check, AlertCircle, TrendingUp, Users, Percent, Sparkles, Heart
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';

const GestionBecas = ({ isDarkMode }) => {
  const [activeTab, setActiveTab] = useState('applications'); // 'applications' | 'active_scholarships' | 'baremo'
  const [scholarships, setScholarships] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [editingScholarship, setEditingScholarship] = useState(null);

  const [form, setForm] = useState({
    id: '',
    studentId: '',
    studentName: '',
    gradeLevel: '1er Año',
    type: 'Socioeconómica', // 'Socioeconómica' | 'Mérito Académico' | 'Mérito Deportivo' | 'Excelencia'
    monthlyIncome: '',
    dependents: '3',
    gpa: '', // Promedio 0-20
    sportsMerit: '',
    discountPercent: '50',
    notes: ''
  });

  useEffect(() => {
    loadScholarshipData();
  }, []);

  const loadScholarshipData = async () => {
    setLoading(true);
    try {
      // 1. Cargar lista real de estudiantes desde Supabase
      const { data: stds } = await supabase
        .from('profiles')
        .select('id, full_name, grade_level, id_card')
        .eq('role', 'student');

      setStudents(stds || []);

      // 2. Cargar solicitudes de becas de localStorage / BD
      const localScholarships = JSON.parse(localStorage.getItem('colegio_scholarships') || '[]');
      setScholarships(localScholarships);

    } catch (err) {
      console.error("Error loading scholarships:", err);
    } finally {
      setLoading(false);
    }
  };

  // ═══ ALGORITMO DE BAREMO SOCIOECONÓMICO Y MÉRITO ═══
  const calculateSuggestedDiscount = (income, dependents, gpa, type) => {
    const inc = parseFloat(income) || 0;
    const dep = parseInt(dependents) || 1;
    const avg = parseFloat(gpa) || 0;
    const perCapitaIncome = inc / Math.max(1, dep);

    let score = 0;

    // Baremo por ingreso per cápita
    if (perCapitaIncome <= 50) score += 50;
    else if (perCapitaIncome <= 100) score += 35;
    else if (perCapitaIncome <= 200) score += 20;

    // Baremo por desempeño académico
    if (avg >= 19) score += 40;
    else if (avg >= 17.5) score += 30;
    else if (avg >= 16) score += 20;

    // Baremo por tipo especial
    if (type === 'Mérito Deportivo' || type === 'Excelencia') score += 20;

    // Determinar porcentaje sugerido
    if (score >= 80) return 100;
    if (score >= 60) return 75;
    if (score >= 40) return 50;
    if (score >= 25) return 25;
    return 15;
  };

  // Métricas Calculadas en Tiempo Real
  const stats = useMemo(() => {
    const total = scholarships.length;
    const active = scholarships.filter(s => s.status === 'approved');
    const pending = scholarships.filter(s => s.status === 'pending');
    const totalDiscountedUSD = active.reduce((sum, s) => {
      // Asumiendo mensualidad promedio de $80
      const discount = (80 * (parseFloat(s.discountPercent) || 0)) / 100;
      return sum + discount;
    }, 0);

    return { total, activeCount: active.length, pendingCount: pending.length, totalDiscountedUSD };
  }, [scholarships]);

  // Filtrado Memoizado
  const filteredScholarships = useMemo(() => {
    const search = searchTerm.toLowerCase();
    return scholarships.filter(item => {
      const name = (item.studentName || '').toLowerCase();
      const code = (item.id || '').toLowerCase();
      const matchesSearch = !search || name.includes(search) || code.includes(search);
      const matchesType = typeFilter === 'all' || item.type === typeFilter;
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      return matchesSearch && matchesType && matchesStatus;
    });
  }, [scholarships, searchTerm, typeFilter, statusFilter]);

  // Guardar / Aprobar Postulación
  const handleSaveScholarship = (e) => {
    e.preventDefault();

    const selectedStudent = students.find(s => s.id === form.studentId);
    const studentName = selectedStudent ? selectedStudent.full_name : form.studentName;
    const gradeLevel = selectedStudent ? (selectedStudent.grade_level || form.gradeLevel) : form.gradeLevel;

    const suggested = calculateSuggestedDiscount(form.monthlyIncome, form.dependents, form.gpa, form.type);

    let updated;
    if (editingScholarship) {
      updated = scholarships.map(s => s.id === editingScholarship.id ? {
        ...form,
        studentName,
        gradeLevel,
        suggestedDiscount: suggested,
        discountPercent: parseFloat(form.discountPercent) || suggested
      } : s);
    } else {
      const newScholarship = {
        ...form,
        id: `BEC-${Date.now().toString().slice(-5)}`,
        studentName,
        gradeLevel,
        suggestedDiscount: suggested,
        discountPercent: parseFloat(form.discountPercent) || suggested,
        status: 'pending', // 'pending' | 'approved' | 'rejected' | 'revoked'
        createdAt: new Date().toISOString().split('T')[0]
      };
      updated = [newScholarship, ...scholarships];
    }

    setScholarships(updated);
    localStorage.setItem('colegio_scholarships', JSON.stringify(updated));
    setShowApplyModal(false);
    setEditingScholarship(null);
  };

  // Cambiar Estatus (Aprobar / Rechazar / Revocar)
  const handleUpdateStatus = (id, newStatus) => {
    const updated = scholarships.map(s => s.id === id ? { ...s, status: newStatus } : s);
    setScholarships(updated);
    localStorage.setItem('colegio_scholarships', JSON.stringify(updated));
  };

  // Eliminar Postulación
  const handleDeleteScholarship = (id) => {
    if (!window.confirm(`¿Estás seguro de eliminar el expediente de beca ${id}?`)) return;
    const updated = scholarships.filter(s => s.id !== id);
    setScholarships(updated);
    localStorage.setItem('colegio_scholarships', JSON.stringify(updated));
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'approved':
        return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
      case 'pending':
        return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'rejected':
        return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'revoked':
        return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
      default:
        return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  return (
    <div className={`space-y-8 pb-16 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>

      {/* ═══ HEADER MODULO ═══ */}
      <div className={`flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b gap-4 ${isDarkMode ? 'border-white/5' : 'border-gray-200'}`}>
        <div>
          <span className={`text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-full border ${isDarkMode ? 'bg-vinotinto-900/30 text-gold border-vinotinto-700/30' : 'bg-vinotinto-50 text-vinotinto-800 border-vinotinto-100'}`}>
            Bienestar & Exoneraciones Estudiantiles
          </span>
          <h2 className={`text-3xl font-display font-black tracking-tight uppercase italic mt-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            Becas & Ayudas Socioeconómicas
          </h2>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => {
              setForm({
                id: '', studentId: '', studentName: '', gradeLevel: '1er Año', type: 'Socioeconómica',
                monthlyIncome: '', dependents: '3', gpa: '', sportsMerit: '', discountPercent: '50', notes: ''
              });
              setEditingScholarship(null);
              setShowApplyModal(true);
            }}
            className="bg-vinotinto-800 hover:bg-vinotinto-900 text-white px-5 py-2.5 rounded-full font-display font-black uppercase tracking-wider text-xs shadow-lg transition-all flex items-center gap-2"
          >
            <Plus size={16} /> Nueva Postulación
          </button>
        </div>
      </div>

      {/* ═══ METRICAS ═══ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className={`p-6 rounded-[2rem] border shadow-xl ${isDarkMode ? 'bg-[#0d0e12] border-white/5' : 'bg-white border-slate-100'}`}>
          <div className="flex items-center justify-between mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Postulaciones Totales</span>
            <div className="p-3 bg-vinotinto-800/10 text-vinotinto-500 rounded-2xl">
              <Award size={22} />
            </div>
          </div>
          <p className="text-3xl font-display font-black tracking-tight">{stats.total}</p>
          <span className="text-[10px] font-bold text-slate-500 uppercase mt-1 block">Expedientes recibidos</span>
        </div>

        <div className={`p-6 rounded-[2rem] border shadow-xl ${isDarkMode ? 'bg-[#0d0e12] border-white/5' : 'bg-white border-slate-100'}`}>
          <div className="flex items-center justify-between mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Becas Activas Aprobadas</span>
            <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-2xl">
              <CheckCircle2 size={22} />
            </div>
          </div>
          <p className="text-3xl font-display font-black tracking-tight text-emerald-500">{stats.activeCount}</p>
          <span className="text-[10px] font-bold text-slate-500 uppercase mt-1 block">Estudiantes exonerados</span>
        </div>

        <div className={`p-6 rounded-[2rem] border shadow-xl ${isDarkMode ? 'bg-[#0d0e12] border-white/5' : 'bg-white border-slate-100'}`}>
          <div className="flex items-center justify-between mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Solicitudes Pendientes</span>
            <div className="p-3 bg-amber-500/10 text-amber-500 rounded-2xl">
              <AlertCircle size={22} />
            </div>
          </div>
          <p className="text-3xl font-display font-black tracking-tight text-amber-500">{stats.pendingCount}</p>
          <span className="text-[10px] font-bold text-slate-500 uppercase mt-1 block">En evaluación de baremo</span>
        </div>

        <div className={`p-6 rounded-[2rem] border shadow-xl ${isDarkMode ? 'bg-[#0d0e12] border-white/5' : 'bg-white border-slate-100'}`}>
          <div className="flex items-center justify-between mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Subsido Mensual Est.</span>
            <div className="p-3 bg-gold/10 text-gold rounded-2xl">
              <DollarSign size={22} />
            </div>
          </div>
          <p className="text-3xl font-display font-black tracking-tight text-gold">${stats.totalDiscountedUSD.toFixed(2)}</p>
          <span className="text-[10px] font-bold text-slate-500 uppercase mt-1 block">Subvención mensual en colegiatura</span>
        </div>
      </div>

      {/* ═══ TABS & FILTROS ═══ */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className={`flex p-1.5 rounded-2xl border ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-100 border-slate-200'}`}>
          <button
            onClick={() => setActiveTab('applications')}
            className={`px-6 py-2.5 rounded-xl font-black uppercase tracking-wider text-xs transition-all ${
              activeTab === 'applications'
                ? 'bg-vinotinto-800 text-white shadow-lg'
                : isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600'
            }`}
          >
            Postulaciones & Baremo
          </button>
          <button
            onClick={() => setActiveTab('active_scholarships')}
            className={`px-6 py-2.5 rounded-xl font-black uppercase tracking-wider text-xs transition-all ${
              activeTab === 'active_scholarships'
                ? 'bg-vinotinto-800 text-white shadow-lg'
                : isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600'
            }`}
          >
            Becas Activas ({stats.activeCount})
          </button>
        </div>

        {/* BUSCADOR */}
        <div className="flex gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Buscar por estudiante o ID..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className={`w-full pl-11 pr-4 py-2.5 rounded-2xl text-xs font-bold border outline-none transition-all ${
                isDarkMode ? 'bg-white/5 border-white/10 text-white focus:border-gold' : 'bg-white border-slate-200 text-slate-900 shadow-sm'
              }`}
            />
          </div>

          <select
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value)}
            className={`px-4 py-2.5 rounded-2xl text-xs font-black border outline-none transition-all ${
              isDarkMode ? 'bg-[#181920] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800 shadow-sm'
            }`}
          >
            <option value="all">Todos los Tipos</option>
            <option value="Socioeconómica">Ayuda Socioeconómica</option>
            <option value="Mérito Académico">Mérito Académico</option>
            <option value="Mérito Deportivo">Mérito Deportivo</option>
            <option value="Excelencia">Excelencia Integral</option>
          </select>
        </div>
      </div>

      {/* ═══ TABLA EXPEDIENTES DE BECAS ═══ */}
      <div className={`rounded-[2.5rem] border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0d0e12] border-white/5' : 'bg-white border-slate-100'}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={`border-b ${isDarkMode ? 'border-white/5 bg-white/5' : 'border-slate-100 bg-slate-50'}`}>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">ID / Estudiante</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Tipo de Beca</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Promedio (GPA)</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Ingreso Per Cápita</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Baremo Sugerido</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Exoneración Aprobada</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Estatus</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDarkMode ? 'divide-white/5' : 'divide-slate-100'}`}>
              {filteredScholarships.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-16 text-center text-slate-500 font-bold italic">
                    No se encontraron expedientes ni postulaciones de becas registradas.
                  </td>
                </tr>
              ) : (
                filteredScholarships.map(s => {
                  const perCapita = ((parseFloat(s.monthlyIncome) || 0) / Math.max(1, parseInt(s.dependents) || 1)).toFixed(2);
                  const isRenovationEligible = (parseFloat(s.gpa) || 0) >= 16;

                  return (
                    <tr key={s.id} className="hover:bg-gold/5 transition-colors">
                      <td className="px-6 py-5">
                        <div>
                          <p className="font-bold text-sm leading-snug">{s.studentName}</p>
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{s.id} · {s.gradeLevel}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5 font-bold text-xs">
                        <span className="text-gold">{s.type}</span>
                      </td>
                      <td className="px-6 py-5">
                        <span className={`font-display font-black text-sm ${parseFloat(s.gpa) >= 17.5 ? 'text-emerald-400' : 'text-slate-300'}`}>
                          {s.gpa} pts
                        </span>
                        <span className={`text-[8px] font-black uppercase tracking-wider block ${isRenovationEligible ? 'text-emerald-500' : 'text-amber-500'}`}>
                          {isRenovationEligible ? 'Apto Renovación' : 'En Riesgo (<16)'}
                        </span>
                      </td>
                      <td className="px-6 py-5 text-xs font-bold text-slate-400">
                        ${perCapita} USD / mes <br />
                        <span className="text-[9px] text-slate-500">({s.dependents} dependientes)</span>
                      </td>
                      <td className="px-6 py-5 font-display font-black text-blue-400 text-sm">
                        {s.suggestedDiscount}% Sugerido
                      </td>
                      <td className="px-6 py-5 font-display font-black text-gold text-base">
                        {s.discountPercent}% OFF
                      </td>
                      <td className="px-6 py-5">
                        <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${getStatusBadge(s.status)}`}>
                          {s.status === 'approved' ? 'Aprobada' : s.status === 'pending' ? 'En Evaluación' : s.status === 'rejected' ? 'Rechazada' : 'Revocada'}
                        </span>
                      </td>
                      <td className="px-6 py-5 text-right space-x-1.5">
                        {s.status === 'pending' && (
                          <button
                            onClick={() => handleUpdateStatus(s.id, 'approved')}
                            className="p-2 bg-emerald-500/10 text-emerald-500 rounded-xl hover:bg-emerald-500 hover:text-white transition-all"
                            title="Aprobar Beca"
                          >
                            <Check size={15} />
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setEditingScholarship(s);
                            setForm({ ...s });
                            setShowApplyModal(true);
                          }}
                          className="p-2 bg-blue-500/10 text-blue-500 rounded-xl hover:bg-blue-500 hover:text-white transition-all"
                          title="Editar Beca"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={() => handleDeleteScholarship(s.id)}
                          className="p-2 bg-red-500/10 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all"
                          title="Eliminar Expediente"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ═══ MODAL POSTULACION Y BAREMO ═══ */}
      {showApplyModal && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <Motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`w-full max-w-xl p-8 rounded-[2.5rem] border shadow-2xl ${isDarkMode ? 'bg-[#0d0e12] border-white/10 text-white' : 'bg-white border-slate-100 text-slate-900'}`}
          >
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-white/5">
              <h3 className="font-display font-black text-xl uppercase italic">
                {editingScholarship ? 'Editar Expediente de Beca' : 'Nueva Postulación de Beca'}
              </h3>
              <button onClick={() => setShowApplyModal(false)} className="p-2 hover:bg-white/10 rounded-full">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveScholarship} className="space-y-4 text-xs font-bold">
              <div>
                <label className="block mb-1 text-slate-400">Seleccionar Estudiante</label>
                {students.length > 0 ? (
                  <select
                    required
                    value={form.studentId}
                    onChange={e => {
                      const st = students.find(s => s.id === e.target.value);
                      setForm({ ...form, studentId: e.target.value, studentName: st ? st.full_name : '' });
                    }}
                    className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-[#181920] border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                  >
                    <option value="">-- Seleccionar Estudiante --</option>
                    {students.map(st => (
                      <option key={st.id} value={st.id}>{st.full_name} ({st.id_card || 'S/N'})</option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    value={form.studentName}
                    onChange={e => setForm({ ...form, studentName: e.target.value })}
                    placeholder="Nombre completo del estudiante"
                    className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 text-slate-400">Tipo de Beca</label>
                  <select
                    value={form.type}
                    onChange={e => setForm({ ...form, type: e.target.value })}
                    className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-[#181920] border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                  >
                    <option value="Socioeconómica">Ayuda Socioeconómica</option>
                    <option value="Mérito Académico">Mérito Académico</option>
                    <option value="Mérito Deportivo">Mérito Deportivo</option>
                    <option value="Excelencia">Excelencia Integral</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 text-slate-400">Promedio Académico (GPA / 20)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="20"
                    required
                    value={form.gpa}
                    onChange={e => setForm({ ...form, gpa: e.target.value })}
                    placeholder="Ej. 18.5"
                    className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 text-slate-400">Ingreso Familiar Mensual ($ USD)</label>
                  <input
                    type="number"
                    required
                    value={form.monthlyIncome}
                    onChange={e => setForm({ ...form, monthlyIncome: e.target.value })}
                    placeholder="Ej. 250"
                    className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                  />
                </div>
                <div>
                  <label className="block mb-1 text-slate-400">Dependientes en el Hogar</label>
                  <input
                    type="number"
                    required
                    value={form.dependents}
                    onChange={e => setForm({ ...form, dependents: e.target.value })}
                    placeholder="Ej. 3"
                    className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                  />
                </div>
              </div>

              {/* BAREMO SUGERIDO EN TIEMPO REAL */}
              {form.monthlyIncome && form.gpa && (
                <div className="p-4 bg-vinotinto-800/10 border border-vinotinto-800/20 rounded-2xl flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-black uppercase text-gold">Cálculo Automático de Baremo</span>
                    <p className="text-xs text-slate-300">Descuento recomendado según algoritmo socioeconómico:</p>
                  </div>
                  <span className="text-2xl font-display font-black text-gold">
                    {calculateSuggestedDiscount(form.monthlyIncome, form.dependents, form.gpa, form.type)}% SUGERIDO
                  </span>
                </div>
              )}

              <div>
                <label className="block mb-1 text-slate-400">Porcentaje de Exoneración Final (% OFF)</label>
                <select
                  value={form.discountPercent}
                  onChange={e => setForm({ ...form, discountPercent: e.target.value })}
                  className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-[#181920] border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                >
                  <option value="15">15% Exoneración Parcial</option>
                  <option value="25">25% Exoneración Parcial</option>
                  <option value="50">50% Media Beca</option>
                  <option value="75">75% Beca Parcial Mayor</option>
                  <option value="100">100% Beca Completa Total</option>
                </select>
              </div>

              <div>
                <label className="block mb-1 text-slate-400">Notas / Justificación del Caso</label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={e => setForm({ ...form, notes: e.target.value })}
                  placeholder="Detalles socioeconómicos o méritos..."
                  className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                />
              </div>

              <button
                type="submit"
                className="w-full py-4 bg-vinotinto-800 hover:bg-vinotinto-900 text-white rounded-xl font-display font-black uppercase tracking-widest mt-4 shadow-lg transition-all"
              >
                {editingScholarship ? 'Guardar Cambios' : 'Registrar Postulación de Beca'}
              </button>
            </form>
          </Motion.div>
        </div>
      )}

    </div>
  );
};

export default GestionBecas;
