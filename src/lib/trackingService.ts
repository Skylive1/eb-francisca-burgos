import { supabase } from './supabaseClient';
export type TrackableItemType = 'material' | 'tarea' | 'cuestionario';

async function record(name: string, args: Record<string,string>) {
  try {
    const { error } = await supabase.rpc(name, args);
    if (error) throw error;
    return true;
  } catch {
    window.dispatchEvent(new CustomEvent('school-warning',{detail:'No se registró este acceso. Comprueba tu conexión y vuelve a abrir el contenido.'}));
    return false;
  }
}
export async function registrarAccesoMateria(id?: string|null) {
  return id ? record('record_student_class_access',{p_class_id:id}) : false;
}
export async function registrarVistaContenido(id?: string|null,item?: string|null,type:TrackableItemType='material') {
  return id && item ? record('record_student_item_view',{p_class_id:id,p_item_id:item,p_item_type:type}) : false;
}