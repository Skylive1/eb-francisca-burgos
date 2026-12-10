import {financeDate,readTransactions,saveTransaction,validAmount,totals,escapeHtml,statusLabel} from '../Shared/finance.mjs';
import React, { useState } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { 
  CreditCard, 
  CheckCircle2, 
  AlertCircle, 
  Download, 
  Upload, 
  ChevronRight, 
  Smartphone, 
  Info,
  Calendar,
  DollarSign,
  ArrowRight,
  FileText,
  X,
  Loader2
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import escudoLogo from '../../escudo.png';

const FinanzasEstudiante = () => {
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState(null);
  const [paymentStep, setPaymentStep] = useState(1); // 1: Info, 2: Form, 3: Success
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState([]);
  const [referencia, setReferencia] = useState('');
  const [montoPagar,setMontoPagar] = useState('');
  const [concept,setConcept] = useState('');
  const [account,setAccount] = useState(null);
  const [failed,setFailed] = useState(false);
  const [rate,setRate] = useState(null);
  const sending = uploadProgress > 0 && uploadProgress < 100;
  const validReport = validAmount(montoPagar) && concept.trim() && referencia.trim();
  const request = React.useRef(0);

  const load = async () => {
    const version = ++request.current;
    setLoading(true);
    try {
      const {data,error} = await supabase.auth.getUser();
      if (error || !data?.user?.id) throw new Error('Sesión no disponible');
      const rows = await readTransactions(supabase,data.user.id);
      if (version !== request.current) return;
      setAccount(data.user);
      setTransactions(rows);
      setFailed(false);
    } catch {
      if (version !== request.current) return;
      setAccount(null);
      setTransactions([]);
      setFailed(true);
    } finally {
      if (version === request.current) setLoading(false);
    }
  };
  React.useEffect(()=>{
    load();
    return ()=>{ request.current++; };
  },[]);

  // La conversión es orientativa. Su disponibilidad no condiciona el historial.
  React.useEffect(()=>{
    const controller = new AbortController();
    fetch('https://ve.dolarapi.com/v1/dolares',{signal:controller.signal,referrerPolicy:'no-referrer'})
      .then(response=>response.ok ? response.json() : [])
      .then(rows=>{
        const source = rows.find(row=>row.fuente==='oficial');
        const value = Number(source?.promedio);
        if (Number.isFinite(value) && value>0 && Number.isFinite(Date.parse(source?.fechaActualizacion)))
          setRate({value,date:new Date(source.fechaActualizacion).toLocaleDateString('es-VE',{timeZone:'America/Caracas'})});
      }).catch(()=>setRate(null));
    return ()=>controller.abort();
  },[]);
  const formatBs = monto => rate ? new Intl.NumberFormat('es-VE',{style:'currency',currency:'VES'}).format(monto*rate.value) : 'Conversión no disponible';
  const esSolvente = transactions.length>0 && transactions.every(t=>t.status==='paid');
  const condition = esSolvente ? 'Todos los movimientos pagados' : 'Movimientos por verificar';

  const handleFileChange = e => {
    const file = e.target.files?.[0];
    if (!file || !['image/png','image/jpeg'].includes(file.type) || !file.size || file.size>5*1024*1024) {
      e.target.value='';
      setSelectedFile(null);
      if (file) alert('Selecciona una imagen JPG o PNG de hasta 5 MB.');
      return;
    }
    setSelectedFile(file);
  };

  const handleEnviarPago = async () => {
    if (sending || !validReport || !selectedFile || !account) return;
    setUploadProgress(10);
    try {
      const {data,error} = await supabase.auth.getUser();
      if (error || data?.user?.id!==account.id) throw new Error('La cuenta cambió');
      const path = 'payments/'+account.id+'/'+crypto.randomUUID()+(selectedFile.type==='image/png'?'.png':'.jpg');
      const upload = await supabase.storage.from('enrollments').upload(path,selectedFile);
      if (upload.error || !upload.data?.path) throw new Error('Carga no confirmada');
      setUploadProgress(70);
      await saveTransaction(supabase.from('transactions').insert({
        student_id:account.id, amount:Number(montoPagar), concept:'Pago · '+concept.trim(),
        status:'in_review', payment_reference:referencia.trim(), file_url:upload.data.path
      }));
      setUploadProgress(100);
      setPaymentStep(3);
      setSelectedFile(null);
      setReferencia('');
      setMontoPagar('');
      setConcept('');
      await load();
    } catch {
      setUploadProgress(0);
      alert('No se pudo confirmar el reporte. Comprueba el historial antes de volver a enviarlo.');
    }
  };

  return (
    <div className="space-y-10 pb-20">
      
      {/* ═══ HEADER DE ESTADO ═══ */}
      <Motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`relative overflow-hidden rounded-[3rem] p-10 text-white shadow-2xl ${
          esSolvente 
            ? 'bg-gradient-to-br from-emerald-600 to-teal-900 shadow-emerald-200/50' 
            : 'bg-gradient-to-br from-[#630d16] via-[#4a0a10] to-[#300008] shadow-vinotinto-200/50'
        }`}
      >
        {/* Decoración */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/4"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-3 mb-4">
              <div className="p-3 bg-white/20 backdrop-blur-md rounded-2xl border border-white/30">
                {esSolvente ? <CheckCircle2 className="w-8 h-8 text-white" /> : <AlertCircle className="w-8 h-8 text-amber-400" />}
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black uppercase tracking-widest bg-white/10 px-4 py-1 rounded-full border border-white/20 w-fit">
                  Estado de Cuenta
                </span>
                <span className="text-xs mt-2">
                  {rate ? 'Referencia DolarAPI · Bs. '+rate.value.toFixed(2)+' · '+rate.date : 'Conversión a bolívares no disponible'}
                </span>
              </div>
            </div>
            <h2 className="text-4xl lg:text-5xl font-black italic tracking-tighter leading-none mb-4">
              {loading ? 'Consultando…' : failed ? 'Historial no disponible' : transactions.length ? condition : 'Sin movimientos'}
            </h2>
            <p className="text-white/80 text-sm font-medium max-w-md">
              El historial incluye los movimientos registrados en el sistema. Si un cargo y un reporte corresponden al mismo pago, consulta a administración para conciliarlos.
            </p>
            <button className="mt-3 underline" disabled={loading || sending} onClick={load}>Actualizar historial</button>
          </div>

          <div className="flex gap-4">
              <button 
                disabled={loading || failed} onClick={() => { setShowPaymentForm(true); setPaymentStep(1); setUploadProgress(0); }}
                className={`px-8 py-5 rounded-[2rem] text-xs font-black uppercase tracking-widest shadow-xl hover:scale-105 active:scale-95 transition-all ${
                  esSolvente
                    ? 'bg-white/20 backdrop-blur-md text-white border border-white/30 hover:bg-white/30'
                    : 'bg-amber-500 text-vinotinto-950 hover:bg-white'
                }`}
              >
                Reportar pago <ArrowRight className="w-4 h-4 inline ml-2" />
              </button>
            <button
              disabled={loading || failed || !transactions.length}
              onClick={async () => {
                const {data,error} = await supabase.auth.getUser();
                if (error || data?.user?.id!==account?.id) return alert('Actualiza el historial para verificar tu sesión.');
                const studentName = escapeHtml(account.user_metadata?.full_name || account.email || 'Estudiante');
                const sums = totals(transactions);
                const today = new Date().toLocaleDateString('es-VE', {timeZone:'America/Caracas',year:'numeric',month:'long',day:'numeric'});

                // Convertir logo a base64 para incrustarlo en el PDF
                let logoBase64 = '';
                try {
                  const img = new Image();
                  img.crossOrigin = 'anonymous';
                  await new Promise((resolve, reject) => {
                    img.onload = resolve;
                    img.onerror = reject;
                    img.src = escudoLogo;
                  });
                  const canvas = document.createElement('canvas');
                  canvas.width = img.naturalWidth;
                  canvas.height = img.naturalHeight;
                  canvas.getContext('2d').drawImage(img, 0, 0);
                  logoBase64 = canvas.toDataURL('image/png');
                } catch (e) {
                  console.warn('Could not convert logo to base64:', e);
                }

                const rows = transactions.map((t, i) => `
                  <tr style="background:${i % 2 === 0 ? '#ffffff' : '#fafbfc'};">
                    <td style="padding:14px 20px;border-bottom:1px solid #eef2f7;font-size:12px;color:#334155;font-weight:500;">${escapeHtml(t.concept)}</td>
                    <td style="padding:14px 20px;border-bottom:1px solid #eef2f7;font-size:12px;color:#64748b;text-align:center;">${financeDate(t.created_at || t.due_date)}</td>
                    <td style="padding:14px 20px;border-bottom:1px solid #eef2f7;font-size:13px;font-weight:700;color:#0f172a;text-align:right;">$${Number(t.amount).toFixed(2)}</td>
                    <td style="padding:14px 20px;border-bottom:1px solid #eef2f7;text-align:center;">
                      <span style="display:inline-block;padding:5px 14px;border-radius:6px;font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:1.2px;${
                        t.status === 'paid' ? 'background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;' :
                        t.status === 'in_review' ? 'background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;' :
                        'background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;'
                      }">${statusLabel(t.status)}</span>
                    </td>
                  </tr>
                `).join('');

                const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Estado de Cuenta - ${studentName}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family:'Plus Jakarta Sans',system-ui,sans-serif; background:#fff; color:#1e293b; }

  .page { max-width:800px; margin:0 auto; padding:0; }

  /* Header con barra vinotinto */
  .top-bar { height:6px; background:linear-gradient(90deg, #7f1d1d 0%, #991b1b 50%, #b91c1c 100%); }
  .header { padding:32px 40px; display:flex; justify-content:space-between; align-items:flex-start; }
  .brand { display:flex; align-items:center; gap:16px; }
  .brand-icon { width:52px; height:52px; border-radius:12px; display:flex; align-items:center; justify-content:center; overflow:hidden; }
  .brand-icon img { width:100%; height:100%; object-fit:contain; }
  .brand-text h1 { font-size:17px; font-weight:800; color:#0f172a; letter-spacing:-0.3px; line-height:1.2; }
  .brand-text p { font-size:10px; color:#94a3b8; font-weight:600; margin-top:3px; letter-spacing:0.5px; text-transform:uppercase; }
  .doc-meta { text-align:right; }
  .doc-meta .doc-type { font-size:9px; font-weight:800; color:#7f1d1d; text-transform:uppercase; letter-spacing:3px; background:#fef2f2; padding:5px 14px; border-radius:6px; border:1px solid #fecaca; display:inline-block; }
  .doc-meta .doc-number { font-size:10px; color:#94a3b8; font-weight:600; margin-top:8px; }
  .doc-meta .doc-date { font-size:11px; color:#64748b; font-weight:500; margin-top:2px; }

  .divider { height:1px; background:#e2e8f0; margin:0 40px; }

  /* Info del estudiante */
  .student-section { padding:28px 40px; }
  .student-grid { display:grid; grid-template-columns:1fr 1fr 1fr 1fr; gap:0; border:1px solid #e2e8f0; border-radius:12px; overflow:hidden; }
  .student-cell { padding:18px 20px; border-right:1px solid #e2e8f0; }
  .student-cell:last-child { border-right:none; }
  .student-cell .sc-label { font-size:9px; font-weight:700; color:#94a3b8; text-transform:uppercase; letter-spacing:1.8px; }
  .student-cell .sc-value { font-size:13px; font-weight:700; color:#0f172a; margin-top:5px; }

  /* Tabla */
  .table-section { padding:0 40px 28px; }
  .table-title { font-size:11px; font-weight:800; color:#64748b; text-transform:uppercase; letter-spacing:2.5px; margin-bottom:16px; }
  table { width:100%; border-collapse:collapse; border:1px solid #e2e8f0; border-radius:10px; overflow:hidden; }
  th { padding:14px 20px; background:#f8fafc; color:#64748b; font-size:9px; font-weight:800; text-transform:uppercase; letter-spacing:2px; text-align:left; border-bottom:2px solid #e2e8f0; }
  th:nth-child(2) { text-align:center; }
  th:nth-child(3) { text-align:right; }
  th:nth-child(4) { text-align:center; }

  /* Resumen */
  .summary { padding:0 40px 28px; display:flex; gap:16px; }
  .summary-card { flex:1; padding:22px 24px; border-radius:12px; border:1px solid #e2e8f0; }
  .summary-card.paid { background:#f0fdf4; border-color:#bbf7d0; }
  .summary-card.pending { background:#fef2f2; border-color:#fecaca; }
  .summary-card.total { background:#f8fafc; }
  .summary-card .sm-label { font-size:9px; font-weight:700; color:#94a3b8; text-transform:uppercase; letter-spacing:1.8px; }
  .summary-card .sm-value { font-size:26px; font-weight:800; margin-top:6px; letter-spacing:-1px; }
  .summary-card.paid .sm-value { color:#047857; }
  .summary-card.pending .sm-value { color:#b91c1c; }
  .summary-card.total .sm-value { color:#0f172a; }

  /* Estado */
  .status-section { padding:0 40px 32px; }
  .status-box { padding:20px 28px; border-radius:12px; display:flex; align-items:center; gap:16px; }
  .status-solvente { background:linear-gradient(135deg, #ecfdf5, #d1fae5); border:1px solid #a7f3d0; }
  .status-pendiente { background:linear-gradient(135deg, #fef2f2, #fee2e2); border:1px solid #fecaca; }
  .status-icon { width:40px; height:40px; border-radius:10px; display:flex; align-items:center; justify-content:center; font-size:20px; }
  .status-solvente .status-icon { background:#d1fae5; }
  .status-pendiente .status-icon { background:#fee2e2; }
  .status-text h3 { font-size:13px; font-weight:800; text-transform:uppercase; letter-spacing:1.5px; }
  .status-solvente .status-text h3 { color:#047857; }
  .status-pendiente .status-text h3 { color:#b91c1c; }
  .status-text p { font-size:11px; color:#64748b; font-weight:500; margin-top:2px; }

  /* Footer */
  .footer { padding:24px 40px; border-top:1px solid #e2e8f0; display:flex; justify-content:space-between; align-items:center; }
  .footer-left { font-size:9px; color:#94a3b8; line-height:1.6; }
  .footer-right { text-align:right; }
  .footer-right .stamp { font-size:9px; font-weight:700; color:#94a3b8; text-transform:uppercase; letter-spacing:1.5px; border:2px solid #cbd5e1; border-radius:8px; padding:8px 16px; }

  @media print {
    body { padding:0; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
    .page { max-width:100%; }
  }
</style></head><body>
<div class="page">

<div class="top-bar"></div>

<div class="header">
  <div class="brand">
    <div class="brand-icon">${logoBase64 ? `<img src="${logoBase64}" alt="Escudo">` : 'FE'}</div>
    <div class="brand-text">
      <h1>U.E. Francisca Elena Burgos D.</h1>
      <p>Unidad Educativa • Gestión Institucional</p>
    </div>
  </div>
  <div class="doc-meta">
    <span class="doc-type">Estado de Cuenta</span>

    <p class="doc-date">${today}</p>
  </div>
</div>

<div class="divider"></div>

<div class="student-section">
  <div class="student-grid">
    <div class="student-cell">
      <div class="sc-label">Estudiante</div>
      <div class="sc-value">${studentName}</div>
    </div>
    <div class="student-cell">
      <div class="sc-label">Período</div>
      <div class="sc-value">Todo el historial</div>
    </div>
    <div class="student-cell">
      <div class="sc-label">Movimientos</div>
      <div class="sc-value">${transactions.length} registros</div>
    </div>
    <div class="student-cell">
      <div class="sc-label">Condición</div>
      <div class="sc-value" style="color:${esSolvente ? '#047857' : '#b91c1c'}">${condition}</div>
    </div>
  </div>
</div>

<div class="table-section">
  <div class="table-title">Detalle de Movimientos</div>
  <table>
    <thead><tr>
      <th>Concepto</th><th>Fecha</th><th>Monto (USD)</th><th>Estado</th>
    </tr></thead>
    <tbody>${rows}</tbody>
  </table>
</div>

<div class="summary">
  <div class="summary-card paid">
    <div class="sm-label">Total Pagado</div>
    <div class="sm-value">$${sums.paid.toFixed(2)}</div>
  </div>
  <div class="summary-card pending">
    <div class="sm-label">Pendiente o vencido</div>
    <div class="sm-value">$${sums.pending.toFixed(2)}</div>
  </div>
  <div class="summary-card total">
    <div class="sm-label">En revisión</div>
    <div class="sm-value">$${sums.review.toFixed(2)}</div>
  </div>
</div>

<div class="status-section">
  <div class="status-box ${esSolvente ? 'status-solvente' : 'status-pendiente'}">
    <div class="status-icon">${esSolvente ? '✓' : '!'}</div>
    <div class="status-text">
      <h3>Resumen informativo</h3>
      <p>Los importes se agrupan por estado. Un cargo y su reporte pueden figurar por separado. Consulta el saldo con administración.</p>
    </div>
  </div>
</div>

<div class="footer">
  <div class="footer-left">
    Documento generado automáticamente por el sistema de gestión institucional.<br>
    No tiene validez fiscal. Para constancias oficiales, diríjase a la administración.
  </div>
  <div class="footer-right">
    <div class="stamp">Sello Institucional</div>
  </div>
</div>

</div>
<script>window.onload = function() { window.print(); }</script>
</body></html>`;

                const blob = new Blob([html], { type: 'text/html' });
                const url = URL.createObjectURL(blob);
                window.open(url, '_blank', 'noopener,noreferrer');
                setTimeout(()=>URL.revokeObjectURL(url),60000);
              }}
              className="px-8 py-5 bg-white/10 backdrop-blur-md text-white border border-white/20 rounded-[2rem] text-xs font-black uppercase tracking-widest hover:bg-white/20 transition-all"
            >
              <Download className="w-4 h-4 inline mr-2" /> Estado PDF
            </button>
          </div>
        </div>
      </Motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* ── COLUMNA IZQUIERDA: LISTA DE MESES ── */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-2xl font-black text-gray-900 tracking-tight italic">Historial de movimientos</h3>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 bg-emerald-500 rounded-full"></span>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Pagado</span>
              <span className="w-3 h-3 bg-red-500 rounded-full ml-2"></span>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Pendiente</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {loading ? (
              <div className="col-span-2 py-20 flex flex-col items-center justify-center text-gray-400">
                <Loader2 className="w-10 h-10 animate-spin mb-4" />
                <p className="text-sm font-bold uppercase tracking-widest">Cargando transacciones...</p>
              </div>
            ) : failed ? <p role="alert">No se pudo consultar el historial. Pulsa Actualizar historial para reintentar.</p> : transactions.length === 0 ? (
              <div className="col-span-2 py-20 flex flex-col items-center justify-center text-gray-400 bg-white rounded-[2rem] border-2 border-dashed border-gray-100">
                <Info className="w-10 h-10 mb-4 opacity-20" />
                <p className="text-sm font-bold uppercase tracking-widest">No hay transacciones registradas</p>
              </div>
            ) : transactions.map((m, i) => (
              <Motion.div 
                key={m.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: Math.min(i,6) * 0.05 }}
                className="bg-white rounded-[2rem] p-6 border border-gray-100 shadow-xl shadow-gray-200/40 group hover:shadow-2xl transition-all"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl ${
                      m.status === 'paid' ? 'bg-emerald-50 text-emerald-600' :
                      m.status === 'in_review' ? 'bg-blue-50 text-blue-600' :
                      'bg-red-50 text-red-600'
                    }`}>
                      <Calendar className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-black text-gray-900">{m.concept}</span>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${
                    m.status === 'paid' ? 'bg-emerald-100 text-emerald-700' :
                    m.status === 'in_review' ? 'bg-blue-100 text-blue-700 animate-pulse' :
                    'bg-red-100 text-red-700 animate-pulse'
                  }`}>
                    {statusLabel(m.status)}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-gray-50">
                  <div>
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Monto</p>
                    <div className="flex flex-col">
                      <p className="text-lg font-black text-gray-900">{formatBs(m.amount)}</p>
                      <p className="text-[10px] font-bold text-vinotinto-600 italic">Ref: ${m.amount} USD</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Fecha</p>
                    <p className="text-xs font-black text-gray-600">{financeDate(m.created_at)}</p>
                  </div>
                </div>
              </Motion.div>
            ))}
          </div>
        </div>

        {/* ── COLUMNA DERECHA: PAGO MÓVIL INFO ── */}
        <div className="space-y-6">
          <h3 className="text-2xl font-black text-gray-900 tracking-tight italic px-2">Datos de Pago</h3>
          
          <div className="bg-white rounded-[2.5rem] p-8 border border-gray-100 shadow-2xl relative overflow-hidden">
             {/* Decoración fondo */}
             <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-vinotinto-50 rounded-full blur-3xl opacity-50"></div>
             
             <div className="relative z-10">
                <div className="flex items-center gap-3 mb-8">
                  <div className="w-12 h-12 bg-vinotinto-800 rounded-2xl flex items-center justify-center shadow-lg shadow-vinotinto-200">
                    <Smartphone className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-gray-900 uppercase tracking-tighter">Pago Móvil</h4>
                    <p className="text-[9px] font-bold text-vinotinto-600 uppercase tracking-widest">Consulta con administración</p>
                  </div>
                </div>

                <p className="text-sm text-gray-700">Antes de transferir, confirma con administración el monto, el método y los datos vigentes del destinatario.</p>

                <div className="mt-8 p-4 bg-amber-50 rounded-2xl border border-amber-100 flex gap-3">
                  <Info className="w-5 h-5 text-amber-600 shrink-0" />
                  <p className="text-[10px] font-medium text-amber-800 leading-relaxed">
                    Asegúrate de guardar el comprobante para subirlo al sistema y validar tu pago.
                  </p>
                </div>
             </div>
          </div>
        </div>

      </div>

      {/* ═══ MODAL DE PAGO ═══ */}
      <AnimatePresence>
        {showPaymentForm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8">
            <Motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !sending && setShowPaymentForm(false)}
              className="absolute inset-0 bg-[#300008]/60 backdrop-blur-md"
            />
            
            <Motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-2xl max-h-[90vh] bg-white rounded-[3rem] shadow-2xl overflow-y-auto flex flex-col md:flex-row"
            >
              {/* Sidebar del Modal */}
              <div className="md:w-64 bg-vinotinto-900 p-8 text-white flex flex-col justify-between relative overflow-hidden">
                <div className="absolute top-0 left-0 w-32 h-32 bg-white/5 rounded-full blur-3xl -translate-y-1/2 -translate-x-1/2"></div>
                
                <div className="relative z-10">
                  <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center mb-6 border border-white/20">
                    <DollarSign className="w-6 h-6 text-amber-400" />
                  </div>
                  <h3 className="text-xl font-black italic mb-2 leading-tight">Reportar Pago</h3>
                  <p className="text-xs text-white/50 font-medium leading-relaxed">Completa el formulario para validar tu mensualidad.</p>
                </div>

                <div className="relative z-10 space-y-4">
                  {[1, 2, 3].map(step => (
                    <div key={step} className="flex items-center gap-3">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black border ${
                        paymentStep >= step ? 'bg-amber-500 text-vinotinto-950 border-amber-500' : 'border-white/20 text-white/40'
                      }`}>
                        {paymentStep > step ? <CheckCircle2 className="w-3.5 h-3.5" /> : step}
                      </div>
                      <span className={`text-[10px] font-black uppercase tracking-widest ${paymentStep >= step ? 'text-white' : 'text-white/30'}`}>
                        {step === 1 ? 'Información' : step === 2 ? 'Subir' : 'Éxito'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Contenido del Modal */}
              <div className="flex-1 p-8 md:p-12 bg-white relative">
                <button 
                  onClick={() => !sending && setShowPaymentForm(false)}
                  className="absolute top-6 right-6 p-2 text-gray-300 hover:text-gray-900 transition-all"
                >
                  <X className="w-6 h-6" />
                </button>

                {paymentStep === 1 && (
                  <Motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-8">
                    <div>
                      <h4 className="text-2xl font-black text-gray-900 tracking-tight italic mb-2">Paso 1: Datos del Pago</h4>
                      <p className="text-sm text-gray-500 font-medium">Introduce la referencia bancaria.</p>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Referencia Bancaria</label>
                        <input 
                          type="text" 
                          required
                          value={referencia}
                          onChange={(e) => setReferencia(e.target.value)}
                          placeholder="Ej: 123456"
                          className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-6 py-4 text-sm font-black focus:border-vinotinto-300 outline-none transition-all shadow-inner"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700">Concepto y período
                          <input value={concept} onChange={e=>setConcept(e.target.value)} className="mt-2 w-full bg-gray-50 rounded-xl px-4 py-4" />
                        </label>
                      </div>
                    </div>
                    <label className="block text-sm font-bold text-gray-700">Monto reportado en USD
                      <input type="number" step="0.01" min="0.01" value={montoPagar} onChange={e=>setMontoPagar(e.target.value)} className="mt-2 w-full bg-gray-50 rounded-xl px-4 py-4" />
                    </label>
                    {rate && validAmount(montoPagar) && <p className="text-sm text-gray-700">Equivalente orientativo según DolarAPI del {rate.date} · {formatBs(Number(montoPagar))}</p>}
                    <button
                      disabled={!validReport}
                      onClick={() => setPaymentStep(2)}
                      className="w-full py-5 bg-vinotinto-800 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl hover:bg-vinotinto-900 transition-all active:scale-95"
                    >
                      Siguiente Paso <ArrowRight className="w-4 h-4 inline ml-2" />
                    </button>
                  </Motion.div>
                )}

                {paymentStep === 2 && (
                  <Motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-8">
                    <div>
                      <h4 className="text-2xl font-black text-gray-900 tracking-tight italic mb-2">Paso 2: Comprobante</h4>
                      <p className="text-sm text-gray-500 font-medium">Adjunta la captura de pantalla de tu Pago Móvil.</p>
                    </div>

                    <div className="relative">
                      <input 
                        type="file" 
                        onChange={handleFileChange}
                        className="hidden" 
                        id="receipt-upload" 
                        accept="image/png,image/jpeg" disabled={sending}
                      />
                      <label 
                        htmlFor="receipt-upload"
                        className={`w-full h-48 border-2 border-dashed rounded-[2rem] flex flex-col items-center justify-center cursor-pointer transition-all ${
                          selectedFile ? 'border-emerald-200 bg-emerald-50' : 'border-gray-200 hover:border-vinotinto-300 hover:bg-vinotinto-50'
                        }`}
                      >
                        {selectedFile ? (
                          <>
                            <FileText className="w-10 h-10 text-emerald-500 mb-3" />
                            <p className="text-xs font-black text-emerald-700">{selectedFile.name}</p>
                            <p className="text-[10px] text-emerald-500/60 font-bold mt-1">Archivo seleccionado</p>
                          </>
                        ) : (
                          <>
                            <Upload className="w-10 h-10 text-gray-300 mb-3 group-hover:text-vinotinto-400" />
                            <p className="text-xs font-black text-gray-500">Selecciona el comprobante</p>
                            <p className="text-[10px] text-gray-300 font-bold mt-1 uppercase tracking-widest">JPG, PNG hasta 5MB</p>
                          </>
                        )}
                      </label>
                      
                      {uploadProgress > 0 && uploadProgress < 100 && (
                        <div className="absolute bottom-0 left-0 h-1 bg-vinotinto-500 transition-all duration-300" style={{ width: `${uploadProgress}%` }}></div>
                      )}
                    </div>

                    <div className="flex gap-4">
                      <button 
                        disabled={sending} onClick={() => setPaymentStep(1)}
                        className="flex-1 py-5 bg-gray-100 text-gray-500 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-gray-200 transition-all"
                      >
                        Atrás
                      </button>
                      <button 
                        onClick={handleEnviarPago}
                        disabled={!selectedFile || sending}
                        className="flex-[2] py-5 bg-vinotinto-800 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl hover:bg-vinotinto-900 transition-all disabled:opacity-30"
                      >
                        {sending ? "Enviando…" : "Enviar reporte"} <CheckCircle2 className="w-4 h-4 inline ml-2" />
                      </button>
                    </div>
                  </Motion.div>
                )}

                {paymentStep === 3 && (
                  <Motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center text-center py-10">
                    <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-6">
                      <CheckCircle2 className="w-10 h-10" />
                    </div>
                    <h4 className="text-3xl font-black text-gray-900 tracking-tight italic mb-4 leading-none">¡Recibido con éxito!</h4>
                    <p className="text-sm text-gray-500 font-medium max-w-xs mb-10 leading-relaxed">
                      Tu reporte quedó registrado para revisión de administración.
                    </p>
                    <button 
                      onClick={() => !sending && setShowPaymentForm(false)}
                      className="px-12 py-5 bg-vinotinto-800 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl hover:bg-vinotinto-900 transition-all"
                    >
                      Entendido
                    </button>
                  </Motion.div>
                )}
              </div>
            </Motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default FinanzasEstudiante;
