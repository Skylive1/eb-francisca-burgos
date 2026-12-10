import { receiptPath, financeDate, readStudents, readTransactions, saveTransaction, reviewTransaction, isReportedPayment, totals, validAmount, statusLabel } from '../Shared/finance.mjs';
import { privateUrl } from '../../lib/supabaseClient';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import {
  CreditCard, Search, CheckCircle2, AlertCircle, Clock,
  DollarSign, TrendingUp, Users, ShieldAlert, FileText,
  ArrowUpRight, ArrowDownRight, Check, X, Filter, Info,
  ExternalLink, Download, User, Calendar, PlusCircle, RefreshCw
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';

const GestionFinanzas = ({ isDarkMode }) => {
  const [students, setStudents] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [partial, setPartial] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [activeTab, setActiveTab] = useState('review'); // 'review' | 'all'
  const [selectedProof, setSelectedProof] = useState(null); // Modal for payment receipt
  const [showManualModal, setShowManualModal] = useState(false);

  const emptyPayment = {studentId:'',concept:'',amount:'',reference:'',status:'paid'};
  const [manualPay,setManualPay] = useState(emptyPayment);
  const [saving,setSaving] = useState(false);
  const [proofError,setProofError] = useState(false);
  const request = React.useRef(0);

  const loadFinancialData = async () => {
    const version = ++request.current;
    setLoading(true);
    try {
      const [profiles,rows] = await Promise.all([readStudents(supabase),readTransactions(supabase)]);
      if (version !== request.current) return;
      setStudents(profiles);
      setTransactions(rows);
      setPartial(false);
    } catch {
      if (version !== request.current) return;
      setStudents([]);
      setTransactions([]);
      setPartial(true);
    } finally {
      if (version === request.current) setLoading(false);
    }
  };
  useEffect(() => { loadFinancialData(); return () => { request.current++; }; }, []);

  const stats = useMemo(() => {
    const cutoff = Date.now() - 30*86400000;
    const byStudent = new Map();
    for (const tx of transactions)
      byStudent.set(tx.student_id, tx.status==='paid' && byStudent.get(tx.student_id)!==false);
    const known = students.filter(s=>byStudent.has(s.id));
    return {
      totalPaid: totals(transactions).paid,
      recentPaid: totals(transactions.filter(t=>Date.parse(t.created_at)>=cutoff)).paid,
      allPaid: known.length ? known.filter(s=>byStudent.get(s.id)).length+' de '+known.length : '—',
      pendingReviews: transactions.filter(isReportedPayment).length
    };
  },[students,transactions]);

  // Función auxiliar: extrae referencia de pago del concept si no está en payment_reference
  const getPaymentRef = (tx) => {
    if (tx.payment_reference) return tx.payment_reference;
    // Buscar patrón (Ref: XXXX) dentro del concepto
    const match = tx.concept && tx.concept.match(/\(Ref:\s*([^)]+)\)/);
    if (match) return match[1].trim();
    return null;
  };

  const save = async (write,done) => {
    if (saving || loading || partial) return;
    setSaving(true);
    try {
      await write();
      done?.();
      await loadFinancialData();
      alert('Movimiento guardado.');
    } catch {
      alert('No se pudo confirmar el cambio. Recarga y verifica el movimiento antes de repetirlo.');
    } finally {
      setSaving(false);
    }
  };

  const handleApprovePayment = tx => save(()=>reviewTransaction(supabase.from('transactions'),tx,true));
  const handleRejectPayment = tx => {
    if (confirm('¿Devolver el reporte a pendiente? Se conservarán la referencia y el comprobante.'))
      save(()=>reviewTransaction(supabase.from('transactions'),tx,false));
  };

  const handleManualPayment = e => {
    e.preventDefault();
    if (!students.some(s=>s.id===manualPay.studentId) || !manualPay.concept.trim() || !validAmount(manualPay.amount))
      return alert('Comprueba estudiante, concepto y monto positivo con hasta dos decimales.');
    const reference = manualPay.reference.trim();
    const row = {
      student_id:manualPay.studentId,
      amount:Number(manualPay.amount),
      concept:'Registro manual · '+manualPay.concept.trim()+(reference ? ' (Ref: '+reference+')' : ''),
      status:manualPay.status,
      paid_at:manualPay.status==='paid' ? new Date().toISOString() : null
    };
    save(()=>saveTransaction(supabase.from('transactions').insert(row)),()=>{
      setShowManualModal(false);
      setManualPay(emptyPayment);
    });
  };

  // Mapa de estudiantes por ID para búsquedas O(1) instantáneas
  const studentMap = useMemo(() => {
    const map = new Map();
    (students || []).forEach(s => map.set(s.id, s));
    return map;
  }, [students]);

  // Obtener nombre de estudiante por su ID (O(1))
  const getStudentName = useCallback((studentId) => {
    const student = studentMap.get(studentId);
    return student ? student.full_name : 'Estudiante Desconocido';
  }, [studentMap]);

  const getStudentGrade = useCallback((studentId) => {
    const student = studentMap.get(studentId);
    return student ? student.grade || student.grade_level || 'Sin Asignar' : 'Sin Asignar';
  }, [studentMap]);

  // Filtrado memoizado de transacciones para evitar cálculos en cada render
  const filteredTransactions = useMemo(() => {
    const search = searchTerm.toLowerCase();
    return transactions.filter(tx => {
      const student = studentMap.get(tx.student_id);
      const studentName = student ? (student.full_name || '').toLowerCase() : 'estudiante desconocido';
      const concept = (tx.concept || '').toLowerCase();
      const ref = (tx.payment_reference || '').toLowerCase();

      const matchesSearch = !search || studentName.includes(search) || concept.includes(search) || ref.includes(search);

      if (activeTab === 'review') {
        return matchesSearch && isReportedPayment(tx);
      } else {
        if (statusFilter === 'all') return matchesSearch;
        return matchesSearch && tx.status === statusFilter;
      }
    });
  }, [transactions, studentMap, searchTerm, activeTab, statusFilter]);

  return (
    <div className={`space-y-8 pb-16 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>

      {/* ═══ HEADER PREMIUM ═══ */}
      <div className="adm-toolbar">
        <h1 className="adm-module-heading">Finanzas</h1>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            disabled={loading || saving} onClick={loadFinancialData}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-full font-display font-black text-xs uppercase tracking-wider border transition-all ${
              isDarkMode
                ? 'bg-white/5 border-white/10 text-white hover:bg-white/10'
                : 'bg-white border-gray-200 text-slate-800 hover:bg-gray-50 shadow-sm'
            }`}
          >
            <RefreshCw className="w-4 h-4 text-vinotinto-800" /> Recargar
          </button>

          <button
            disabled={loading || partial || saving} onClick={() => setShowManualModal(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-vinotinto-800 text-white font-display font-black text-xs uppercase tracking-wider shadow-lg shadow-vinotinto-900/30 hover:bg-vinotinto-900 hover:scale-105 active:scale-95 transition-all"
          >
            <PlusCircle className="w-4 h-4" /> Registrar Pago
          </button>
        </div>
      </div>

      {/* ═══ MÉTODOS Y MÉTRICAS ═══ */}
      {partial && <p className="adm-warning" role="alert">No se pudieron consultar todos los pagos. Se ocultaron las cifras. Pulsa Recargar para volver a intentar.</p>}
      <p className="adm-finance-note">Solo se muestran movimientos del sistema. Los registros antiguos del navegador se conservan aparte. Verifica los cargos y reportes relacionados antes de cerrar caja. Aprobar un reporte solo actualiza ese movimiento.</p>
      {loading ? <p role="status">Cargando movimientos…</p> : !partial && <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

        {/* Recaudado */}
        <div className={`backdrop-blur-md rounded-[2.5rem] p-8 border relative overflow-hidden group ${
          isDarkMode ? 'bg-white/5 border-white/10 text-white shadow-2xl' : 'bg-white border-slate-100 shadow-xl shadow-slate-200/50 text-slate-900'
        }`}>
          <div className="absolute top-0 right-0 w-32 h-32 bg-vinotinto-800/10 rounded-full blur-2xl -translate-y-1/3 translate-x-1/3 group-hover:scale-125 transition-transform duration-500"></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <div className="p-3.5 bg-vinotinto-800/10 rounded-2xl text-vinotinto-800">
              <DollarSign className="w-6 h-6" />
            </div>

          </div>
          <p className={`${isDarkMode ? 'text-slate-400' : 'text-slate-500'} text-xs font-black uppercase tracking-widest`}>Total Recaudado</p>
          <h3 className={`text-3xl font-display font-black tracking-tight mt-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            ${stats.totalPaid.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>

        {/* Ingresos Mes */}
        <div className={`backdrop-blur-md rounded-[2.5rem] p-8 border relative overflow-hidden group ${
          isDarkMode ? 'bg-white/5 border-white/10 text-white shadow-2xl' : 'bg-white border-slate-100 shadow-xl shadow-slate-200/50 text-slate-900'
        }`}>
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl -translate-y-1/3 translate-x-1/3 group-hover:scale-125 transition-transform duration-500"></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <div className="p-3.5 bg-emerald-500/10 rounded-2xl text-emerald-600">
              <TrendingUp className="w-6 h-6" />
            </div>
            <span className={`text-[10px] font-black uppercase px-3 py-1 rounded-full ${isDarkMode ? 'text-slate-400 bg-white/5' : 'text-slate-500 bg-slate-100'}`}>
              Últimos 30 días
            </span>
          </div>
          <p className={`${isDarkMode ? 'text-slate-400' : 'text-slate-500'} text-xs font-black uppercase tracking-widest`}>Pagados registrados en el período</p>
          <h3 className={`text-3xl font-display font-black tracking-tight mt-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            ${stats.recentPaid.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>

        {/* Tasa Solvencia */}
        <div className={`backdrop-blur-md rounded-[2.5rem] p-8 border relative overflow-hidden group ${
          isDarkMode ? 'bg-white/5 border-white/10 text-white shadow-2xl' : 'bg-white border-slate-100 shadow-xl shadow-slate-200/50 text-slate-900'
        }`}>
          <div className="absolute top-0 right-0 w-32 h-32 bg-gold/10 rounded-full blur-2xl -translate-y-1/3 translate-x-1/3 group-hover:scale-125 transition-transform duration-500"></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <div className="p-3.5 bg-gold/10 rounded-2xl text-gold-600">
              <Users className="w-6 h-6" />
            </div>
          </div>
          <p className={`${isDarkMode ? 'text-slate-400' : 'text-slate-500'} text-xs font-black uppercase tracking-widest`}>Estudiantes con todos sus movimientos pagados</p>
          <h3 className={`text-3xl font-display font-black tracking-tight mt-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            {stats.allPaid}
          </h3>
        </div>

        {/* En Espera de Validación */}
        <div className={`backdrop-blur-md rounded-[2.5rem] p-8 border relative overflow-hidden group ${
          isDarkMode ? 'bg-white/5 border-white/10 text-white shadow-2xl' : 'bg-white border-slate-100 shadow-xl shadow-slate-200/50 text-slate-900'
        }`}>
          <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/10 rounded-full blur-2xl -translate-y-1/3 translate-x-1/3 group-hover:scale-125 transition-transform duration-500"></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <div className="p-3.5 bg-red-500/10 rounded-2xl text-red-500">
              <Clock className="w-6 h-6" />
            </div>
            {stats.pendingReviews > 0 && (
              <span className="text-[10px] font-black uppercase text-red-500 bg-red-500/10 px-3 py-1 rounded-full animate-pulse">
                Urgente
              </span>
            )}
          </div>
          <p className={`${isDarkMode ? 'text-slate-400' : 'text-slate-500'} text-xs font-black uppercase tracking-widest`}>En Espera de Validación</p>
          <h3 className={`text-3xl font-display font-black tracking-tight mt-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            {stats.pendingReviews} {stats.pendingReviews === 1 ? 'pago' : 'pagos'}
          </h3>
        </div>

      </div>

      {/* ═══ INTERFAZ PRINCIPAL CON PESTAÑAS ═══ */}
      <div className={`backdrop-blur-md border rounded-[3rem] p-8 transition-colors ${
        isDarkMode ? 'bg-white/5 border-white/10 shadow-2xl' : 'bg-white border-slate-100 shadow-xl shadow-slate-200/50'
      }`}>

        {/* Filtros e Interruptores */}
        <div className={`flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-8 pb-6 border-b ${
          isDarkMode ? 'border-white/10' : 'border-slate-200'
        }`}>

          {/* Tabs */}
          <div className={`flex items-center p-1.5 rounded-2xl border ${
            isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-100 border-slate-200'
          }`}>
            <button
              onClick={() => setActiveTab('review')}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl font-display font-black text-[10px] uppercase tracking-widest transition-all ${
                activeTab === 'review'
                  ? 'bg-vinotinto-800 text-white shadow-xl shadow-vinotinto-900/20'
                  : isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bandeja de Validación
              {stats.pendingReviews > 0 && (
                <span className="ml-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-[9px] font-black text-white leading-none">
                  {stats.pendingReviews}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('all')}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl font-display font-black text-[10px] uppercase tracking-widest transition-all ${
                activeTab === 'all'
                  ? 'bg-vinotinto-800 text-white shadow-xl shadow-vinotinto-900/20'
                  : isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Historial de Transacciones
            </button>
          </div>

          {/* Buscador y Filtro de Estado */}
          <div className="flex flex-wrap items-center gap-4 w-full lg:w-auto">

            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar estudiante o concepto..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`w-full sm:w-64 pl-11 pr-4 py-3 border rounded-xl text-xs font-semibold outline-none transition-all ${
                  isDarkMode
                    ? 'bg-white/5 hover:bg-white/10 focus:bg-white/10 border-white/10 text-slate-100 placeholder:text-slate-500'
                    : 'bg-white border-gray-200 text-slate-900 placeholder:text-gray-400 shadow-sm focus:border-vinotinto-800'
                }`}
              />
            </div>

            {activeTab === 'all' && (
              <div className={`flex items-center gap-2 border px-3 py-2 rounded-xl ${
                isDarkMode ? 'bg-white/5 border-white/10 text-slate-300' : 'bg-white border-gray-200 text-slate-800 shadow-sm'
              }`}>
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-transparent font-bold text-xs outline-none cursor-pointer"
                >
                  <option value="all" className={isDarkMode ? "bg-slate-900 text-white" : "bg-white text-slate-900"}>Todos los Estados</option>
                  <option value="paid" className={isDarkMode ? "bg-slate-900 text-white" : "bg-white text-slate-900"}>Pagado</option>
                  <option value="pending" className={isDarkMode ? "bg-slate-900 text-white" : "bg-white text-slate-900"}>Pendiente</option>
                  <option value="in_review" className={isDarkMode ? "bg-slate-900 text-white" : "bg-white text-slate-900"}>En Revisión</option>
                  <option value="overdue" className={isDarkMode ? "bg-slate-900 text-white" : "bg-white text-slate-900"}>Vencido</option>
                </select>
              </div>
            )}

          </div>

        </div>

        {/* ═══ TAB CONTENT 1: REVIEW QUEUE ═══ */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <RefreshCw className="w-10 h-10 text-gold animate-spin mb-4" />
            <p className={`${isDarkMode ? 'text-slate-400' : 'text-slate-500'} text-sm font-semibold uppercase tracking-wider`}>Cargando registros financieros...</p>
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className={`flex flex-col items-center justify-center py-24 border border-dashed rounded-[2.5rem] ${
            isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'
          }`}>
            <CheckCircle2 className="w-16 h-16 text-emerald-500/40 mb-4 animate-pulse" />
            <h4 className={`text-lg font-black uppercase tracking-widest ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
              {activeTab === 'review' ? '¡Bandeja al día!' : 'Sin registros encontrados'}
            </h4>
            <p className="text-slate-500 text-sm font-medium mt-1 text-center px-6">
              {activeTab === 'review'
                ? 'No hay ningún reporte de pago pendiente por validar en este momento.'
                : 'Intenta reajustar los filtros de búsqueda.'}
            </p>
          </div>
        ) : activeTab === 'review' ? (

          <div className="space-y-4">
            {filteredTransactions.map((tx) => (
              <div
                key={tx.id}
                className={`flex flex-col lg:flex-row items-center justify-between p-6 border rounded-[2rem] transition-all duration-300 gap-6 ${
                  isDarkMode
                    ? 'bg-white/5 hover:bg-white/10 border-white/5 text-white'
                    : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200/70 text-slate-900 shadow-sm'
                }`}
              >
                {/* Estudiante e Info */}
                <div className="flex items-center gap-5 w-full lg:w-auto">
                  <div className="w-12 h-12 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center shrink-0">
                    <Clock className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-3">
                      <h4 className={`font-bold text-base tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{getStudentName(tx.student_id)}</h4>
                      <span className="text-[9px] font-black uppercase text-vinotinto-800 bg-vinotinto-50 border border-vinotinto-100 px-2 py-0.5 rounded-md">
                        {getStudentGrade(tx.student_id)}
                      </span>
                    </div>
                    <p className={`${isDarkMode ? 'text-slate-400' : 'text-slate-600'} text-sm font-semibold mt-1`}>{tx.concept}</p>
                    <div className={`flex items-center gap-4 mt-2 text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                      <span>Ref: {getPaymentRef(tx) || 'S/N'}</span>
                      <span>•</span>
                      <span>Fecha: {financeDate(tx.created_at)}</span>
                    </div>
                  </div>
                </div>

                {/* Acciones y Monto */}
                <div className={`flex items-center justify-between lg:justify-end w-full lg:w-auto gap-8 border-t lg:border-t-0 pt-4 lg:pt-0 ${
                  isDarkMode ? 'border-white/10' : 'border-slate-200'
                }`}>

                  {/* Comprobante adjunto */}
                  {tx.file_url && (
                    <button
                      onClick={() => Promise.resolve().then(()=>privateUrl('enrollments',receiptPath(tx.file_url,tx.student_id))).then(url=>{setProofError(false);setSelectedProof(url)}).catch(()=>alert('No se pudo abrir el comprobante.'))}
                      className="flex items-center gap-1.5 text-xs text-vinotinto-800 hover:underline font-black uppercase tracking-widest transition-all"
                    >
                      <FileText className="w-4 h-4" /> Recibo <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <div className="text-right">
                    <span className={`text-2xl font-display font-black tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      ${Number(tx.amount).toFixed(2)}
                    </span>
                    <p className="text-[9px] text-vinotinto-800 font-black uppercase tracking-widest mt-0.5">{tx.status === 'in_review' ? 'En Revisión' : 'Pago Reportado'}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      disabled={saving} onClick={() => handleRejectPayment(tx)}
                      className="p-3 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white rounded-xl active:scale-95 transition-all shadow-sm"
                      title="Rechazar y re-establecer pendiente"
                    >
                      <X className="w-4 h-4" />
                    </button>

                    <button
                      disabled={saving} onClick={() => handleApprovePayment(tx)}
                      className="flex items-center gap-1 px-5 py-3 bg-vinotinto-800 hover:bg-vinotinto-900 text-white font-display font-black text-xs uppercase tracking-widest rounded-xl active:scale-95 transition-all shadow-lg shadow-vinotinto-900/20"
                    >
                      <Check className="w-4 h-4" /> Validar
                    </button>
                  </div>

                </div>

              </div>
            ))}
          </div>

        ) : (

          /* ═══ TAB CONTENT 2: GLOBAL TRANSACTION LIST ═══ */
          <div className={`overflow-x-auto rounded-2xl border custom-scrollbar ${
            isDarkMode ? 'border-white/10' : 'border-slate-200'
          }`}>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={`border-b font-black text-[10px] uppercase tracking-wider ${
                  isDarkMode ? 'bg-white/5 border-white/10 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-600'
                }`}>
                  <th className="p-6">Estudiante</th>
                  <th className="p-6">Concepto</th>
                  <th className="p-6">Fecha Cargo</th>
                  <th className="p-6">Monto</th>
                  <th className="p-6 text-center">Estado</th>
                  <th className="p-6 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className={`divide-y font-medium text-xs ${
                isDarkMode ? 'divide-white/5 text-slate-300' : 'divide-slate-200/60 text-slate-800'
              }`}>
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className={`transition-colors ${isDarkMode ? 'hover:bg-white/5' : 'hover:bg-slate-50'}`}>

                    {/* Estudiante */}
                    <td className="p-6">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isDarkMode ? 'bg-white/5 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                          <User className="w-4 h-4" />
                        </div>
                        <div>
                          <p className={`font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>{getStudentName(tx.student_id)}</p>
                          <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">
                            {getStudentGrade(tx.student_id)}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Concepto */}
                    <td className="p-6">
                      <p className={`font-semibold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>{tx.concept}</p>
                      {tx.payment_reference && (
                        <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">
                          Ref: {tx.payment_reference}
                        </p>
                      )}
                    </td>

                    {/* Fecha */}
                    <td className={`p-6 font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      {financeDate(tx.created_at || tx.due_date)}
                    </td>

                    {/* Monto */}
                    <td className={`p-6 font-display font-black text-base ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      ${Number(tx.amount).toFixed(2)}
                    </td>

                    {/* Estado */}
                    <td className="p-6 text-center">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest leading-none ${
                        tx.status === 'paid' ? 'bg-emerald-500/10 text-emerald-600' :
                        tx.status === 'pending' ? 'bg-amber-500/10 text-amber-600' :
                        tx.status === 'in_review' ? 'bg-blue-500/10 text-blue-600' :
                        'bg-red-500/10 text-red-600'
                      }`}>
                        {statusLabel(tx.status)}
                      </span>
                    </td>

                    {/* Acciones */}
                    <td className="p-6 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {tx.file_url && (
                          <button
                            onClick={() => Promise.resolve().then(()=>privateUrl('enrollments',receiptPath(tx.file_url,tx.student_id))).then(url=>{setProofError(false);setSelectedProof(url)}).catch(()=>alert('No se pudo abrir el comprobante.'))}
                            className={`p-2 rounded-lg transition-all ${isDarkMode ? 'hover:bg-white/10 text-slate-400 hover:text-white' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'}`}
                            title="Ver Recibo"
                          >
                            <FileText className="w-4 h-4" />
                          </button>
                        )}

                        {tx.status === 'in_review' && (
                          <>
                            <button
                              disabled={saving} onClick={() => handleApprovePayment(tx)}
                              className="p-2 hover:bg-emerald-500/20 rounded-lg text-emerald-600 transition-all"
                              title="Aprobar"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              disabled={saving} onClick={() => handleRejectPayment(tx)}
                              className="p-2 hover:bg-red-500/20 rounded-lg text-red-500 transition-all"
                              title="Rechazar"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        )}

                        {tx.status === 'pending' && (
                          <button
                            disabled={saving} onClick={() => handleApprovePayment(tx)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-display font-black text-[9px] uppercase tracking-widest rounded-lg transition-all"
                            title="Marcar como pagado manualmente"
                          >
                            Abonar
                          </button>
                        )}
                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        )}

      </div>

      </>}
      {/* ═══ MODAL 1: RECIBO DE PAGO COMPROBANTE ═══ */}
      <AnimatePresence>
        {selectedProof && (
          <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <Motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className={`rounded-[2.5rem] p-8 max-w-lg w-full relative shadow-2xl text-center border ${
                isDarkMode ? 'bg-slate-900 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <button
                onClick={() => setSelectedProof(null)}
                className={`absolute top-6 right-6 p-2 rounded-full transition-all ${
                  isDarkMode ? 'bg-white/5 text-slate-400 hover:text-white' : 'bg-slate-100 text-slate-500 hover:text-slate-900'
                }`}
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className={`text-xl font-display font-black mb-6 uppercase tracking-wider italic flex items-center justify-center gap-2 ${
                isDarkMode ? 'text-white' : 'text-slate-900'
              }`}>
                <FileText className="w-6 h-6 text-vinotinto-800" /> Comprobante de Pago
              </h3>

              <div className={`w-full h-80 rounded-2xl overflow-hidden flex items-center justify-center border relative ${
                isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'
              }`}>
                {proofError ? <p role="alert">No se pudo mostrar el comprobante. Intenta abrir el original.</p> :
                  <img src={selectedProof} alt="Recibo" className="w-full h-full object-contain" onError={()=>setProofError(true)} />}
              </div>

              <div className="mt-8 flex justify-center gap-4">
                <a
                  href={selectedProof}
                  target="_blank"
                  rel="noreferrer"
                  className={`flex items-center gap-2 px-6 py-3.5 rounded-xl border font-bold text-xs uppercase tracking-widest transition-all ${
                    isDarkMode ? 'bg-white/5 border-white/10 hover:bg-white/10 text-white' : 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-800'
                  }`}
                >
                  Abrir Original <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <button
                  onClick={() => setSelectedProof(null)}
                  className="px-8 py-3.5 rounded-xl bg-vinotinto-800 hover:bg-vinotinto-900 font-display font-black text-xs uppercase tracking-widest text-white transition-all shadow-lg shadow-vinotinto-900/20"
                >
                  Listo
                </button>
              </div>

            </Motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ═══ MODAL 2: MANUAL TRANSACTION REGISTRATION ═══ */}
      <AnimatePresence>
        {showManualModal && (
          <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <Motion.div
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 30, opacity: 0 }}
              className={`border rounded-[2.5rem] p-10 max-w-md w-full relative shadow-2xl ${
                isDarkMode ? 'bg-slate-900 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <button
                onClick={() => !saving && setShowManualModal(false)}
                className={`absolute top-6 right-6 p-2 rounded-full transition-all ${
                  isDarkMode ? 'bg-white/5 text-slate-400 hover:text-white' : 'bg-slate-100 text-slate-500 hover:text-slate-900'
                }`}
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-2xl font-display font-black text-vinotinto-800 mb-2 uppercase tracking-tighter italic">
                Registrar Transacción
              </h3>
              <p className={`${isDarkMode ? 'text-slate-400' : 'text-slate-500'} text-xs font-semibold mb-6`}>
                Permite abonar, penalizar o cargar un recibo manualmente para cualquier alumno.
              </p>

              <form onSubmit={handleManualPayment} className="space-y-5">

                {/* Estudiante */}
                <div className="space-y-2">
                  <label className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Estudiante *</label>
                  <select
                    value={manualPay.studentId}
                    onChange={(e) => setManualPay(prev => ({ ...prev, studentId: e.target.value }))}
                    className={`w-full px-4 py-3 border rounded-xl text-xs font-semibold outline-none cursor-pointer ${
                      isDarkMode ? 'bg-white/5 border-white/10 text-slate-200' : 'bg-white border-slate-300 text-slate-900 shadow-sm'
                    }`}
                    required
                  >
                    <option value="" className={isDarkMode ? "bg-slate-900 text-white" : "bg-white text-slate-900"}>Selecciona Estudiante...</option>
                    {students.map(s => (
                      <option key={s.id} value={s.id} className={isDarkMode ? "bg-slate-900 text-white" : "bg-white text-slate-900"}>
                        {s.full_name} ({s.grade || s.grade_level || 'Grado S/A'})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Concepto */}
                <div className="space-y-2">
                  <label className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Concepto / Detalle *</label>
                  <input placeholder="Concepto y período del movimiento"
                    value={manualPay.concept}
                    onChange={(e) => setManualPay(prev => ({ ...prev, concept: e.target.value }))}
                    className={`w-full px-4 py-3 border rounded-xl text-xs font-semibold outline-none cursor-pointer ${
                      isDarkMode ? 'bg-white/5 border-white/10 text-slate-200' : 'bg-white border-slate-300 text-slate-900 shadow-sm'
                    }`}
                    required
                  />
                </div>

                {/* Monto y Referencia */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Monto ($ USD) *</label>
                    <input
                      type="number"
                      step="0.01" min="0.01"
                      value={manualPay.amount}
                      onChange={(e) => setManualPay(prev => ({ ...prev, amount: e.target.value }))}
                      className={`w-full px-4 py-3 border rounded-xl text-xs font-semibold outline-none ${
                        isDarkMode ? 'bg-white/5 border-white/10 text-slate-200' : 'bg-white border-slate-300 text-slate-900 shadow-sm'
                      }`}
                      placeholder="0.00"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Referencia / Recibo</label>
                    <input
                      type="text"
                      value={manualPay.reference}
                      onChange={(e) => setManualPay(prev => ({ ...prev, reference: e.target.value }))}
                      className={`w-full px-4 py-3 border rounded-xl text-xs font-semibold outline-none ${
                        isDarkMode ? 'bg-white/5 border-white/10 text-slate-200' : 'bg-white border-slate-300 text-slate-900 shadow-sm'
                      }`}
                      placeholder="Ej: 994829"
                    />
                  </div>
                </div>

                {/* Estado */}
                <div className="space-y-2">
                  <label className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Estado de Transacción</label>
                  <div className="flex gap-4">
                    <label className={`flex items-center gap-2 cursor-pointer text-xs font-semibold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      <input
                        type="radio"
                        name="manualStatus"
                        value="paid"
                        checked={manualPay.status === 'paid'}
                        onChange={() => setManualPay(prev => ({ ...prev, status: 'paid' }))}
                        className="accent-vinotinto-800"
                      /> Pagado / Abonado
                    </label>
                    <label className={`flex items-center gap-2 cursor-pointer text-xs font-semibold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      <input
                        type="radio"
                        name="manualStatus"
                        value="pending"
                        checked={manualPay.status === 'pending'}
                        onChange={() => setManualPay(prev => ({ ...prev, status: 'pending' }))}
                        className="accent-amber-500"
                      /> Pendiente de Pago
                    </label>
                  </div>
                </div>

                <div className="pt-4 flex gap-4">
                  <button
                    type="button"
                    onClick={() => !saving && setShowManualModal(false)}
                    className={`flex-1 py-3.5 rounded-xl border font-bold text-xs uppercase tracking-widest transition-all text-center ${
                      isDarkMode ? 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-300' : 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    Cancelar
                  </button>

                  <button
                    type="submit" disabled={saving}
                    className="flex-1 py-3.5 rounded-xl bg-vinotinto-800 hover:bg-vinotinto-900 font-display font-black text-xs uppercase tracking-widest text-white transition-all shadow-lg shadow-vinotinto-900/20 text-center"
                  >
                    Registrar
                  </button>
                </div>

              </form>

            </Motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default GestionFinanzas;
