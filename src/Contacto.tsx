import { sendSchoolMail } from './lib/schoolMail';
import React from 'react';
import { motion } from 'framer-motion';
import { Phone, Mail, MapPin, Clock, Send } from 'lucide-react';

const Contacto = () => {
  const [formData, setFormData] = React.useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ok:boolean,text:string}|null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFeedback(null);
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFeedback(null);
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-School-Delivery': 'browser' },
        body: JSON.stringify(formData),
        signal: AbortSignal.timeout(25000)
      });
      const result = await response.json();
      if (response.ok && (result.delivery || result.success === true)) {
        if (result.delivery) await sendSchoolMail(result.delivery);
        setFeedback({ok:true,text:'Mensaje enviado. Gracias por escribirnos.'});
        setFormData({ name: '', email: '', subject: '', message: '' });
      } else {
        setFeedback({ok:false,text:response.status===400 ? 'Revisa el nombre, el correo, el asunto y el mensaje.' : 'No se pudo confirmar el envío del mensaje.'});
      }
    } catch (error) {
      setFeedback({ok:false,text:'No se pudo confirmar el envío del correo. Tus datos siguen en el formulario.'});
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Main Content */}
      <section className="py-32 px-8 bg-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-12 gap-16">
            {/* Contact Info Column */}
            <div className="lg:col-span-5 space-y-12">
              <div>
                <span className="text-gold font-display font-black uppercase tracking-[0.4em] text-sm mb-4 block">Información Directa</span>
                <h3 className="text-4xl md:text-5xl font-display font-black text-slate-900 leading-none tracking-tighter italic mb-8">
                  Nuestras <span className="text-vinotinto">Oficinas</span>
                </h3>
              </div>

              <div className="grid gap-6">
                {[
                  {
                    Icon: Phone,
                    iconColor: "text-gold",
                    label: "Llámanos",
                    value: "+58 424-5833511",
                    sub: "Atención Lunes a Viernes"
                  },
                  {
                    Icon: Mail,
                    iconColor: "text-vinotinto",
                    label: "Correo Electrónico",
                    value: "contacto@febd.edu.ve",
                    sub: "Respondemos en menos de 24h"
                  },
                  {
                    Icon: MapPin,
                    iconColor: "text-gold",
                    label: "Ubicación",
                    value: "Municipio Dabajuro, Edo. Falcón",
                    sub: "Venezuela"
                  },
                  {
                    Icon: Clock,
                    iconColor: "text-vinotinto",
                    label: "Horario Escolar",
                    value: "7:00 AM – 4:00 PM",
                    sub: "Horario Corrido"
                  }
                ].map((item, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    className="flex items-start gap-6 p-8 bg-slate-50 rounded-[2rem] border border-slate-100 hover:bg-white hover:shadow-2xl hover:border-vinotinto/10 transition-all duration-500 group"
                  >
                    <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-500 shrink-0">
                      <item.Icon size={24} className={item.iconColor} />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">{item.label}</p>
                      <p className="text-lg font-display font-black text-slate-900 tracking-tight">{i < 3 ? <a className="hover:underline" href={['tel:+584245833511','mailto:'+item.value,'#ubicacion'][i]}>{item.value}</a> : item.value}</p>
                      <p className="text-slate-500 text-xs font-medium mt-1">{item.sub}</p>
                    </div>
                  </motion.div>
                ))}
              </div>

              </div>

            {/* Form Column */}
            <div className="lg:col-span-7">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="relative"
              >
                <div className="absolute -inset-4 bg-vinotinto/5 blur-3xl rounded-[3rem]"></div>
                <div className="relative bg-white border border-slate-100 p-8 md:p-12 rounded-[3rem] shadow-2xl">
                  <h4 className="text-2xl font-display font-black text-slate-900 uppercase tracking-tight mb-8 italic">
                    Envíanos un <span className="text-vinotinto">Mensaje</span>
                  </h4>

                  <form onSubmit={handleSubmit} aria-busy={isSubmitting} className="space-y-6">
                    <fieldset disabled={isSubmitting} className="space-y-6 min-w-0">
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label htmlFor="Contacto-name" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nombre Completo</label>
                        <input
                          type="text"
                          name="name"
                          id="Contacto-name" maxLength={320} pattern={'.*\\S.*'}
                          value={formData.name}
                          onChange={handleChange}
                          required
                          placeholder="Ej: Juan Pérez"
                          className="w-full px-6 py-5 bg-slate-50 border border-slate-100 rounded-2xl text-slate-900 placeholder:text-slate-300 focus:border-gold focus:bg-white outline-none transition-all font-medium text-sm"
                        />
                      </div>
                      <div className="space-y-2">
                        <label htmlFor="Contacto-email" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Correo Electrónico</label>
                        <input
                          type="email"
                          name="email"
                          id="Contacto-email" maxLength={320}
                          value={formData.email}
                          onChange={handleChange}
                          required
                          placeholder="juan@correo.com"
                          className="w-full px-6 py-5 bg-slate-50 border border-slate-100 rounded-2xl text-slate-900 placeholder:text-slate-300 focus:border-gold focus:bg-white outline-none transition-all font-medium text-sm"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="Contacto-subject" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Asunto</label>
                      <select
                        name="subject"
                        id="Contacto-subject"
                        value={formData.subject}
                        onChange={handleChange}
                        required
                        className="w-full px-6 py-5 bg-slate-50 border border-slate-100 rounded-2xl text-slate-900 outline-none transition-all font-medium text-sm appearance-none cursor-pointer focus:border-gold focus:bg-white"
                        style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23b8860b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 24px center' }}
                      >
                        <option value="">Seleccione un motivo</option>
                        <option value="admisiones">Admisiones</option>
                        <option value="administrativo">Administrativo</option>
                        <option value="academico">Académico</option>
                        <option value="otro">Otro</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="Contacto-message" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Mensaje</label>
                      <textarea
                        name="message"
                        id="Contacto-message" maxLength={8000}
                        value={formData.message}
                        onChange={handleChange}
                        required
                        rows={6}
                        placeholder="¿Cómo podemos ayudarle?"
                        className="w-full px-6 py-5 bg-slate-50 border border-slate-100 rounded-2xl text-slate-900 placeholder:text-slate-300 focus:border-gold focus:bg-white outline-none transition-all font-medium text-sm resize-none"
                      ></textarea>
                    </div>

                    <motion.button
                      whileHover={{ scale: isSubmitting ? 1 : 1.02, boxShadow: isSubmitting ? "none" : "0 20px 40px -10px rgba(122, 0, 38, 0.2)" }}
                      whileTap={{ scale: isSubmitting ? 1 : 0.98 }}
                      disabled={isSubmitting}
                      className="w-full bg-vinotinto text-white py-6 rounded-2xl font-display font-black uppercase tracking-widest text-sm flex items-center justify-center gap-3 group relative overflow-hidden disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                      <span className="relative z-10">{isSubmitting ? 'Enviando...' : 'Enviar Mensaje'}</span>
                      <Send size={18} className="relative z-10 group-hover:translate-x-2 group-hover:-translate-y-1 transition-transform" />
                      <div className="absolute inset-0 bg-gold translate-y-full group-hover:translate-y-0 transition-transform duration-500"></div>
                    </motion.button>
                    </fieldset>
                    {feedback && <p role={feedback.ok?'status':'alert'} className={feedback.ok?'text-emerald-800':'text-red-800'}>{feedback.text}</p>}
                  </form>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Map Section */}
      <section id="ubicacion" className="school-wrap admission-notice">
        <div><p className="school-label">Ubicación</p><h2>Dabajuro, estado Falcón</h2>
        <p>Para coordinar tu visita y confirmar la dirección de la sede, comunícate con el colegio.</p></div>
        <a className="school-btn" href="https://www.google.com/maps/search/?api=1&amp;query=Colegio+Francisca+Elena+Burgos+Dabajuro+Falcon" target="_blank" rel="noreferrer">Buscar en Google Maps</a>
      </section>
    </>
  );
};

export default Contacto;
