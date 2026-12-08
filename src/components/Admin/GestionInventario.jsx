import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import {
  Package, Search, Plus, Edit2, Trash2, CheckCircle2, AlertTriangle,
  Wrench, Clock, UserCheck, ArrowRightLeft, DollarSign, Calendar,
  Laptop, ShieldCheck, Filter, X, Save, RefreshCw, FileText, Check, AlertCircle
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';

const GestionInventario = ({ isDarkMode }) => {
  const [activeTab, setActiveTab] = useState('catalog'); // 'catalog' | 'loans' | 'maintenance'
  const [assets, setAssets] = useState([]);
  const [loans, setLoans] = useState([]);
  const [maintenances, setMaintenances] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Modals
  const [showAssetModal, setShowAssetModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [assetForm, setAssetForm] = useState({
    id: '', name: '', category: 'Tecnología', serial: '', status: 'excellent', location: '', value: ''
  });

  const [showLoanModal, setShowLoanModal] = useState(false);
  const [loanForm, setLoanForm] = useState({
    assetId: '', teacherName: '', loanDate: new Date().toISOString().split('T')[0], dueDate: '', notes: ''
  });

  const [showMainModal, setShowMainModal] = useState(false);
  const [mainForm, setMainForm] = useState({
    assetId: '', type: 'Preventivo', provider: '', scheduledDate: '', cost: '', details: '', status: 'scheduled'
  });

  useEffect(() => {
    loadInventoryData();
  }, []);

  const loadInventoryData = async () => {
    setLoading(true);
    try {
      // 1. Cargar perfiles de profesores desde Supabase
      const { data: profs } = await supabase
        .from('profiles')
        .select('id, full_name')
        .eq('role', 'teacher');

      setTeachers(profs || []);

      // 2. Cargar activos de localStorage o mantener limpio
      const localAssets = JSON.parse(localStorage.getItem('colegio_inventory_assets') || '[]');
      setAssets(localAssets);

      // 3. Cargar préstamos
      const localLoans = JSON.parse(localStorage.getItem('colegio_inventory_loans') || '[]');
      setLoans(localLoans);

      // 4. Cargar mantenimientos
      const localMains = JSON.parse(localStorage.getItem('colegio_inventory_mains') || '[]');
      setMaintenances(localMains);

    } catch (err) {
      console.error("Error loading inventory:", err);
    } finally {
      setLoading(false);
    }
  };

  // Métricas Calculadas
  const stats = useMemo(() => {
    const totalAssets = assets.length;
    const totalValue = assets.reduce((sum, a) => sum + (parseFloat(a.value) || 0), 0);
    const activeLoansCount = loans.filter(l => l.status === 'active').length;
    const maintenanceCount = assets.filter(a => a.status === 'maintenance').length + maintenances.filter(m => m.status === 'in_process').length;

    return { totalAssets, totalValue, activeLoansCount, maintenanceCount };
  }, [assets, loans, maintenances]);

  // Filtrado de Activos Memoizado
  const filteredAssets = useMemo(() => {
    const search = searchTerm.toLowerCase();
    return assets.filter(item => {
      const name = (item.name || '').toLowerCase();
      const code = (item.id || '').toLowerCase();
      const location = (item.location || '').toLowerCase();
      const matchesSearch = !search || name.includes(search) || code.includes(search) || location.includes(search);
      const matchesCat = categoryFilter === 'all' || item.category === categoryFilter;
      return matchesSearch && matchesCat;
    });
  }, [assets, searchTerm, categoryFilter]);

  // Guardar/Editar Activo
  const handleSaveAsset = (e) => {
    e.preventDefault();
    let updated;
    if (editingAsset) {
      updated = assets.map(a => a.id === editingAsset.id ? { ...assetForm, value: parseFloat(assetForm.value) || 0 } : a);
    } else {
      const newId = `INV-2026-${String(assets.length + 1).padStart(3, '0')}`;
      const newAsset = {
        ...assetForm,
        id: newId,
        value: parseFloat(assetForm.value) || 0,
        created_at: new Date().toISOString().split('T')[0]
      };
      updated = [newAsset, ...assets];
    }
    setAssets(updated);
    localStorage.setItem('colegio_inventory_assets', JSON.stringify(updated));
    setShowAssetModal(false);
    setEditingAsset(null);
  };

  // Eliminar Activo
  const handleDeleteAsset = (id) => {
    if (!window.confirm(`¿Estás seguro de dar de baja o eliminar el activo ${id}?`)) return;
    const updated = assets.filter(a => a.id !== id);
    setAssets(updated);
    localStorage.setItem('colegio_inventory_assets', JSON.stringify(updated));
  };

  // Emitir Préstamo a Docente
  const handleCreateLoan = (e) => {
    e.preventDefault();
    const asset = assets.find(a => a.id === loanForm.assetId);
    if (!asset) return;

    const newLoan = {
      id: `LOAN-${Date.now().toString().slice(-4)}`,
      assetId: asset.id,
      assetName: asset.name,
      teacherName: loanForm.teacherName,
      loanDate: loanForm.loanDate,
      dueDate: loanForm.dueDate,
      status: 'active',
      notes: loanForm.notes
    };

    const updatedLoans = [newLoan, ...loans];
    setLoans(updatedLoans);
    localStorage.setItem('colegio_inventory_loans', JSON.stringify(updatedLoans));
    setShowLoanModal(false);
    setLoanForm({ assetId: '', teacherName: '', loanDate: new Date().toISOString().split('T')[0], dueDate: '', notes: '' });
  };

  // Devolver Préstamo
  const handleReturnLoan = (loanId) => {
    const updated = loans.map(l => l.id === loanId ? { ...l, status: 'returned' } : l);
    setLoans(updated);
    localStorage.setItem('colegio_inventory_loans', JSON.stringify(updated));
  };

  // Programar Mantenimiento
  const handleCreateMaintenance = (e) => {
    e.preventDefault();
    const asset = assets.find(a => a.id === mainForm.assetId);

    const newMain = {
      id: `MAIN-${Date.now().toString().slice(-4)}`,
      assetId: mainForm.assetId,
      assetName: asset ? asset.name : 'Equipo Institucional',
      type: mainForm.type,
      provider: mainForm.provider,
      scheduledDate: mainForm.scheduledDate,
      cost: parseFloat(mainForm.cost) || 0,
      status: mainForm.status,
      details: mainForm.details
    };

    const updatedMains = [newMain, ...maintenances];
    setMaintenances(updatedMains);
    localStorage.setItem('colegio_inventory_mains', JSON.stringify(updatedMains));

    // Si está en proceso, actualizar estado del activo a 'maintenance'
    if (mainForm.status === 'in_process') {
      const updatedAssets = assets.map(a => a.id === mainForm.assetId ? { ...a, status: 'maintenance' } : a);
      setAssets(updatedAssets);
      localStorage.setItem('colegio_inventory_assets', JSON.stringify(updatedAssets));
    }

    setShowMainModal(false);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'excellent':
        return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
      case 'good':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'maintenance':
        return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'retired':
        return 'bg-red-500/10 text-red-500 border-red-500/20';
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
            Control Operativo Institucional
          </span>
          <h2 className={`text-3xl font-display font-black tracking-tight uppercase italic mt-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            Inventario & Activos
          </h2>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => {
              setAssetForm({ id: '', name: '', category: 'Tecnología', serial: '', status: 'excellent', location: '', value: '' });
              setEditingAsset(null);
              setShowAssetModal(true);
            }}
            className="bg-vinotinto-800 hover:bg-vinotinto-900 text-white px-5 py-2.5 rounded-full font-display font-black uppercase tracking-wider text-xs shadow-lg transition-all flex items-center gap-2"
          >
            <Plus size={16} /> Registrar Activo
          </button>
        </div>
      </div>

      {/* ═══ METRICAS PRINCIPALES ═══ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className={`p-6 rounded-[2rem] border shadow-xl ${isDarkMode ? 'bg-[#0d0e12] border-white/5' : 'bg-white border-slate-100'}`}>
          <div className="flex items-center justify-between mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Total Bienes Registrados</span>
            <div className="p-3 bg-vinotinto-800/10 text-vinotinto-500 rounded-2xl">
              <Package size={22} />
            </div>
          </div>
          <p className="text-3xl font-display font-black tracking-tight">{stats.totalAssets}</p>
          <span className="text-[10px] font-bold text-slate-500 uppercase mt-1 block">Catálogo físico activo</span>
        </div>

        <div className={`p-6 rounded-[2rem] border shadow-xl ${isDarkMode ? 'bg-[#0d0e12] border-white/5' : 'bg-white border-slate-100'}`}>
          <div className="flex items-center justify-between mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Valor Estimado Activos</span>
            <div className="p-3 bg-gold/10 text-gold rounded-2xl">
              <DollarSign size={22} />
            </div>
          </div>
          <p className="text-3xl font-display font-black tracking-tight text-gold">${stats.totalValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
          <span className="text-[10px] font-bold text-slate-500 uppercase mt-1 block">Patrimonio escolar evaluado</span>
        </div>

        <div className={`p-6 rounded-[2rem] border shadow-xl ${isDarkMode ? 'bg-[#0d0e12] border-white/5' : 'bg-white border-slate-100'}`}>
          <div className="flex items-center justify-between mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Préstamos Activos</span>
            <div className="p-3 bg-blue-500/10 text-blue-500 rounded-2xl">
              <Laptop size={22} />
            </div>
          </div>
          <p className="text-3xl font-display font-black tracking-tight text-blue-500">{stats.activeLoansCount}</p>
          <span className="text-[10px] font-bold text-slate-500 uppercase mt-1 block">Equipos en uso por docentes</span>
        </div>

        <div className={`p-6 rounded-[2rem] border shadow-xl ${isDarkMode ? 'bg-[#0d0e12] border-white/5' : 'bg-white border-slate-100'}`}>
          <div className="flex items-center justify-between mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">En Mantenimiento</span>
            <div className="p-3 bg-amber-500/10 text-amber-500 rounded-2xl">
              <Wrench size={22} />
            </div>
          </div>
          <p className="text-3xl font-display font-black tracking-tight text-amber-500">{stats.maintenanceCount}</p>
          <span className="text-[10px] font-bold text-slate-500 uppercase mt-1 block">Revisiones técnicas</span>
        </div>
      </div>

      {/* ═══ TABS DE NAVEGACION ═══ */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className={`flex p-1.5 rounded-2xl border ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-100 border-slate-200'}`}>
          <button
            onClick={() => setActiveTab('catalog')}
            className={`px-6 py-2.5 rounded-xl font-black uppercase tracking-wider text-xs transition-all ${
              activeTab === 'catalog'
                ? 'bg-vinotinto-800 text-white shadow-lg'
                : isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600'
            }`}
          >
            Catálogo de Bienes
          </button>
          <button
            onClick={() => setActiveTab('loans')}
            className={`px-6 py-2.5 rounded-xl font-black uppercase tracking-wider text-xs transition-all ${
              activeTab === 'loans'
                ? 'bg-vinotinto-800 text-white shadow-lg'
                : isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600'
            }`}
          >
            Préstamos a Docentes ({stats.activeLoansCount})
          </button>
          <button
            onClick={() => setActiveTab('maintenance')}
            className={`px-6 py-2.5 rounded-xl font-black uppercase tracking-wider text-xs transition-all ${
              activeTab === 'maintenance'
                ? 'bg-vinotinto-800 text-white shadow-lg'
                : isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600'
            }`}
          >
            Mantenimiento Preventivo
          </button>
        </div>

        {activeTab === 'loans' && (
          <button
            onClick={() => setShowLoanModal(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-full font-display font-black uppercase tracking-wider text-xs shadow-lg transition-all flex items-center gap-2"
          >
            <Plus size={16} /> Emitir Préstamo
          </button>
        )}

        {activeTab === 'maintenance' && (
          <button
            onClick={() => setShowMainModal(true)}
            className="bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-full font-display font-black uppercase tracking-wider text-xs shadow-lg transition-all flex items-center gap-2"
          >
            <Wrench size={16} /> Programar Servicio
          </button>
        )}
      </div>

      {/* ═══ TAB 1: CATALOGO DE BIENES ═══ */}
      {activeTab === 'catalog' && (
        <div className="space-y-6">
          {/* BUSCADOR Y FILTROS */}
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Buscar por código, nombre o ubicación..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className={`w-full pl-12 pr-4 py-3 rounded-2xl text-xs font-bold border outline-none transition-all ${
                  isDarkMode ? 'bg-white/5 border-white/10 text-white focus:border-gold' : 'bg-white border-slate-200 text-slate-900 shadow-sm'
                }`}
              />
            </div>

            <select
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              className={`px-4 py-3 rounded-2xl text-xs font-black border outline-none transition-all ${
                isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800 shadow-sm'
              }`}
            >
              <option value="all">Todas las Categorías</option>
              <option value="Tecnología">Tecnología e Informática</option>
              <option value="Audiovisual">Audiovisual y Sonido</option>
              <option value="Laboratorio">Equipos de Laboratorio</option>
              <option value="Mobiliario">Mobiliario Escolar</option>
              <option value="Deportes">Deportes y Recreación</option>
            </select>
          </div>

          {/* TABLA CATALOGO */}
          <div className={`rounded-[2.5rem] border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0d0e12] border-white/5' : 'bg-white border-slate-100'}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={`border-b ${isDarkMode ? 'border-white/5 bg-white/5' : 'border-slate-100 bg-slate-50'}`}>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Código / Nombre</th>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Categoría</th>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Ubicación</th>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Estado</th>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Valor USD</th>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDarkMode ? 'divide-white/5' : 'divide-slate-100'}`}>
                  {filteredAssets.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-16 text-center text-slate-500 font-bold italic">
                        No se encontraron activos registrados en el catálogo.
                      </td>
                    </tr>
                  ) : (
                    filteredAssets.map(asset => (
                      <tr key={asset.id} className="hover:bg-gold/5 transition-colors">
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-vinotinto-800/10 border border-vinotinto-800/20 flex items-center justify-center text-vinotinto-500 font-bold text-xs">
                              {asset.id.slice(-3)}
                            </div>
                            <div>
                              <p className="font-bold text-sm leading-snug">{asset.name}</p>
                              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{asset.id} · Serial: {asset.serial || 'N/A'}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-5 text-xs font-bold text-slate-400">
                          {asset.category}
                        </td>
                        <td className="px-6 py-5 text-xs font-bold">
                          {asset.location}
                        </td>
                        <td className="px-6 py-5">
                          <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${getStatusBadge(asset.status)}`}>
                            {asset.status === 'excellent' ? 'Excelente' : asset.status === 'good' ? 'Bueno' : asset.status === 'maintenance' ? 'En Mantenimiento' : 'De Baja'}
                          </span>
                        </td>
                        <td className="px-6 py-5 font-display font-black text-gold text-sm">
                          ${parseFloat(asset.value).toFixed(2)}
                        </td>
                        <td className="px-6 py-5 text-right space-x-2">
                          <button
                            onClick={() => {
                              setEditingAsset(asset);
                              setAssetForm({ ...asset });
                              setShowAssetModal(true);
                            }}
                            className="p-2 bg-blue-500/10 text-blue-500 rounded-xl hover:bg-blue-500 hover:text-white transition-all"
                            title="Editar bien"
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            onClick={() => handleDeleteAsset(asset.id)}
                            className="p-2 bg-red-500/10 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all"
                            title="Dar de baja"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═══ TAB 2: PRESTAMOS A DOCENTES ═══ */}
      {activeTab === 'loans' && (
        <div className="space-y-6">
          <div className={`rounded-[2.5rem] border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0d0e12] border-white/5' : 'bg-white border-slate-100'}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={`border-b ${isDarkMode ? 'border-white/5 bg-white/5' : 'border-slate-100 bg-slate-50'}`}>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">ID Préstamo</th>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Equipo Asignado</th>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Docente Responsable</th>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Fechas</th>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Estatus</th>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDarkMode ? 'divide-white/5' : 'divide-slate-100'}`}>
                  {loans.map(loan => (
                    <tr key={loan.id} className="hover:bg-gold/5 transition-colors">
                      <td className="px-6 py-5 font-mono text-xs font-bold text-slate-400">
                        {loan.id}
                      </td>
                      <td className="px-6 py-5 font-bold text-sm">
                        {loan.assetName}
                      </td>
                      <td className="px-6 py-5 text-xs font-bold text-vinotinto-500">
                        {loan.teacherName}
                      </td>
                      <td className="px-6 py-5 text-xs font-medium text-slate-400">
                        Salida: {loan.loanDate} <br />
                        Retorno: <span className="font-bold text-slate-200">{loan.dueDate}</span>
                      </td>
                      <td className="px-6 py-5">
                        <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                          loan.status === 'active' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                        }`}>
                          {loan.status === 'active' ? 'En Uso' : 'Devuelto'}
                        </span>
                      </td>
                      <td className="px-6 py-5 text-right">
                        {loan.status === 'active' && (
                          <button
                            onClick={() => handleReturnLoan(loan.id)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider shadow-md transition-all flex items-center gap-1.5 ml-auto"
                          >
                            <Check size={14} /> Marcar Devuelto
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═══ TAB 3: MANTENIMIENTO PREVENTIVO ═══ */}
      {activeTab === 'maintenance' && (
        <div className="space-y-6">
          <div className={`rounded-[2.5rem] border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0d0e12] border-white/5' : 'bg-white border-slate-100'}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={`border-b ${isDarkMode ? 'border-white/5 bg-white/5' : 'border-slate-100 bg-slate-50'}`}>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">ID Servicio</th>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Bien / Equipo</th>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Tipo & Proveedor</th>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Fecha / Costo</th>
                    <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Estatus</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDarkMode ? 'divide-white/5' : 'divide-slate-100'}`}>
                  {maintenances.map(m => (
                    <tr key={m.id} className="hover:bg-gold/5 transition-colors">
                      <td className="px-6 py-5 font-mono text-xs font-bold text-slate-400">
                        {m.id}
                      </td>
                      <td className="px-6 py-5">
                        <p className="font-bold text-sm">{m.assetName}</p>
                        <p className="text-[10px] text-slate-500 font-medium">{m.details}</p>
                      </td>
                      <td className="px-6 py-5 text-xs font-bold">
                        <span className="text-amber-500">{m.type}</span>
                        <p className="text-[10px] text-slate-400 font-normal">{m.provider}</p>
                      </td>
                      <td className="px-6 py-5 text-xs font-medium">
                        <p className="font-bold">{m.scheduledDate}</p>
                        <span className="text-gold font-display font-black">${parseFloat(m.cost).toFixed(2)}</span>
                      </td>
                      <td className="px-6 py-5">
                        <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                          m.status === 'in_process' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20 animate-pulse' :
                          m.status === 'completed' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                          'bg-blue-500/10 text-blue-500 border-blue-500/20'
                        }`}>
                          {m.status === 'in_process' ? 'En Proceso' : m.status === 'completed' ? 'Concluido' : 'Programado'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL REGISTRAR/EDITAR ACTIVO ═══ */}
      {showAssetModal && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <Motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`w-full max-w-lg p-8 rounded-[2.5rem] border shadow-2xl ${isDarkMode ? 'bg-[#0d0e12] border-white/10 text-white' : 'bg-white border-slate-100 text-slate-900'}`}
          >
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-white/5">
              <h3 className="font-display font-black text-xl uppercase italic">
                {editingAsset ? 'Editar Activo' : 'Registrar Nuevo Bien Físico'}
              </h3>
              <button onClick={() => setShowAssetModal(false)} className="p-2 hover:bg-white/10 rounded-full">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveAsset} className="space-y-4 text-xs font-bold">
              <div>
                <label className="block mb-1 text-slate-400">Nombre del Bien / Equipo</label>
                <input
                  type="text"
                  required
                  value={assetForm.name}
                  onChange={e => setAssetForm({ ...assetForm, name: e.target.value })}
                  placeholder="Ej. Laptop Dell Vostro 15"
                  className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 text-slate-400">Categoría</label>
                  <select
                    value={assetForm.category}
                    onChange={e => setAssetForm({ ...assetForm, category: e.target.value })}
                    className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-[#181920] border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                  >
                    <option value="Tecnología">Tecnología e Informática</option>
                    <option value="Audiovisual">Audiovisual y Sonido</option>
                    <option value="Laboratorio">Laboratorio</option>
                    <option value="Mobiliario">Mobiliario Escolar</option>
                    <option value="Deportes">Deportes</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 text-slate-400">Número de Serial / Código</label>
                  <input
                    type="text"
                    value={assetForm.serial}
                    onChange={e => setAssetForm({ ...assetForm, serial: e.target.value })}
                    placeholder="Ej. SN-994012"
                    className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 text-slate-400">Ubicación Física</label>
                  <input
                    type="text"
                    required
                    value={assetForm.location}
                    onChange={e => setAssetForm({ ...assetForm, location: e.target.value })}
                    placeholder="Ej. Laboratorio 1"
                    className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                  />
                </div>
                <div>
                  <label className="block mb-1 text-slate-400">Valor Estimado ($ USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={assetForm.value}
                    onChange={e => setAssetForm({ ...assetForm, value: e.target.value })}
                    placeholder="450.00"
                    className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 text-slate-400">Estado del Bien</label>
                <select
                  value={assetForm.status}
                  onChange={e => setAssetForm({ ...assetForm, status: e.target.value })}
                  className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-[#181920] border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                >
                  <option value="excellent">Excelente (Nuevo / Como nuevo)</option>
                  <option value="good">Bueno (Operativo)</option>
                  <option value="maintenance">En Mantenimiento</option>
                  <option value="retired">De Baja / Obsoleto</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-4 bg-vinotinto-800 hover:bg-vinotinto-900 text-white rounded-xl font-display font-black uppercase tracking-widest mt-4 shadow-lg transition-all"
              >
                {editingAsset ? 'Guardar Cambios' : 'Registrar en Inventario'}
              </button>
            </form>
          </Motion.div>
        </div>
      )}

      {/* ═══ MODAL EMITIR PRESTAMO ═══ */}
      {showLoanModal && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <Motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`w-full max-w-lg p-8 rounded-[2.5rem] border shadow-2xl ${isDarkMode ? 'bg-[#0d0e12] border-white/10 text-white' : 'bg-white border-slate-100 text-slate-900'}`}
          >
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-white/5">
              <h3 className="font-display font-black text-xl uppercase italic">
                Emitir Préstamo a Docente
              </h3>
              <button onClick={() => setShowLoanModal(false)} className="p-2 hover:bg-white/10 rounded-full">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateLoan} className="space-y-4 text-xs font-bold">
              <div>
                <label className="block mb-1 text-slate-400">Seleccionar Equipo / Bien</label>
                <select
                  required
                  value={loanForm.assetId}
                  onChange={e => setLoanForm({ ...loanForm, assetId: e.target.value })}
                  className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-[#181920] border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                >
                  <option value="">-- Seleccionar Equipo --</option>
                  {assets.filter(a => a.status !== 'retired').map(a => (
                    <option key={a.id} value={a.id}>{a.name} ({a.id}) - {a.location}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mb-1 text-slate-400">Nombre del Docente Responsable</label>
                <input
                  type="text"
                  required
                  value={loanForm.teacherName}
                  onChange={e => setLoanForm({ ...loanForm, teacherName: e.target.value })}
                  placeholder="Ej. Prof. Carlos Mendoza"
                  className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 text-slate-400">Fecha de Salida</label>
                  <input
                    type="date"
                    required
                    value={loanForm.loanDate}
                    onChange={e => setLoanForm({ ...loanForm, loanDate: e.target.value })}
                    className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                  />
                </div>
                <div>
                  <label className="block mb-1 text-slate-400">Fecha Estimada Devolución</label>
                  <input
                    type="date"
                    required
                    value={loanForm.dueDate}
                    onChange={e => setLoanForm({ ...loanForm, dueDate: e.target.value })}
                    className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 text-slate-400">Notas / Motivo del Préstamo</label>
                <textarea
                  rows={3}
                  value={loanForm.notes}
                  onChange={e => setLoanForm({ ...loanForm, notes: e.target.value })}
                  placeholder="Observaciones de entrega..."
                  className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                />
              </div>

              <button
                type="submit"
                className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-display font-black uppercase tracking-widest mt-4 shadow-lg transition-all"
              >
                Registrar Préstamo
              </button>
            </form>
          </Motion.div>
        </div>
      )}

      {/* ═══ MODAL PROGRAMAR MANTENIMIENTO ═══ */}
      {showMainModal && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <Motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`w-full max-w-lg p-8 rounded-[2.5rem] border shadow-2xl ${isDarkMode ? 'bg-[#0d0e12] border-white/10 text-white' : 'bg-white border-slate-100 text-slate-900'}`}
          >
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-white/5">
              <h3 className="font-display font-black text-xl uppercase italic">
                Programar Servicio de Mantenimiento
              </h3>
              <button onClick={() => setShowMainModal(false)} className="p-2 hover:bg-white/10 rounded-full">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateMaintenance} className="space-y-4 text-xs font-bold">
              <div>
                <label className="block mb-1 text-slate-400">Seleccionar Equipo / Área</label>
                <select
                  required
                  value={mainForm.assetId}
                  onChange={e => setMainForm({ ...mainForm, assetId: e.target.value })}
                  className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-[#181920] border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                >
                  <option value="">-- Seleccionar Equipo --</option>
                  {assets.map(a => (
                    <option key={a.id} value={a.id}>{a.name} ({a.id}) - {a.location}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 text-slate-400">Tipo de Servicio</label>
                  <select
                    value={mainForm.type}
                    onChange={e => setMainForm({ ...mainForm, type: e.target.value })}
                    className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-[#181920] border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                  >
                    <option value="Preventivo">Preventivo</option>
                    <option value="Correctivo">Correctivo</option>
                    <option value="Calibración">Calibración / Ajuste</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 text-slate-400">Técnico / Proveedor</label>
                  <input
                    type="text"
                    required
                    value={mainForm.provider}
                    onChange={e => setMainForm({ ...mainForm, provider: e.target.value })}
                    placeholder="Ej. Soporte Técnico C.A."
                    className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 text-slate-400">Fecha Programada</label>
                  <input
                    type="date"
                    required
                    value={mainForm.scheduledDate}
                    onChange={e => setMainForm({ ...mainForm, scheduledDate: e.target.value })}
                    className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                  />
                </div>
                <div>
                  <label className="block mb-1 text-slate-400">Costo Estimado ($ USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={mainForm.cost}
                    onChange={e => setMainForm({ ...mainForm, cost: e.target.value })}
                    placeholder="50.00"
                    className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 text-slate-400">Detalles de las Reparaciones</label>
                <textarea
                  rows={3}
                  required
                  value={mainForm.details}
                  onChange={e => setMainForm({ ...mainForm, details: e.target.value })}
                  placeholder="Descripción de fallas o labores de mantenimiento..."
                  className={`w-full p-3 rounded-xl border outline-none ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                />
              </div>

              <button
                type="submit"
                className="w-full py-4 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-display font-black uppercase tracking-widest mt-4 shadow-lg transition-all"
              >
                Agendar Mantenimiento
              </button>
            </form>
          </Motion.div>
        </div>
      )}

    </div>
  );
};

export default GestionInventario;
