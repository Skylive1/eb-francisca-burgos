"""Genera los diagramas de la tesis con PyMuPDF."""
from pathlib import Path
import pymupdf as pdf
import math
out=Path(__file__).resolve().parents[1]/'docs'/'diagramas'
out.mkdir(parents=True,exist_ok=True)
doc=pdf.open()
ink='193245'; muted='466074'; wine='822842'; teal='086A68'; blue='285CA0'; gold='925B14'; line='627C8C'
def col(h):return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
def txt(x,y,s,size=14,c=ink,b=False,center=False):
 f='hebo' if b else 'helv'
 for i,t in enumerate(s.split('|')):
  w=pdf.get_text_length(t,fontname=f,fontsize=size)
  p.insert_text((x-w/2 if center else x,y+i*(size+5)),t,fontname=f,fontsize=size,color=col(c))
def rect(x,y,w,h,fill='FFFFFF',stroke='BCCBD1',r=0):
 p.draw_rect((x,y,x+w,y+h),color=col(stroke),fill=col(fill),width=1.1,radius=r or None)
def path(pts,c=line,arrow=True,dash=False):
 p.draw_polyline(pts,color=col(c),width=1.6,dashes='[5 4] 0' if dash else None)
 if arrow:
  (a,b),(x,y)=pts[-2:];u=math.atan2(y-b,x-a)
  p.draw_polyline([(x-8*math.cos(u-.4),y-8*math.sin(u-.4)),(x,y),(x-8*math.cos(u+.4),y-8*math.sin(u+.4))],color=col(c),width=1.6)
def head(n,title,sub):
 global p
 p=doc.new_page(width=1200,height=850)
 txt(44,38,'U.E.P. FRANCISCA ELENA BURGOS     /     AULA VIRTUAL',12,wine,True)
 txt(1100,38,n+'   /   02',12,muted,True)
 txt(44,82,title,31,ink,True);txt(44,110,sub,15,muted)
 path([(44,128),(1156,128)],wine,False)
def box(x,y,w,h,s,c=ink,fill='FFFFFF',bold=False):
 rect(x,y,w,h,fill,c,.18);txt(x+w/2,y+h/2+5-9.5*s.count('|'),s,14,c,bold,True)
def finish(name):
 (out/(name+'.svg')).write_text(p.get_svg_image(text_as_path=False),encoding='utf8')
 p.get_pixmap(matrix=pdf.Matrix(2,2)).save(out/(name+'.png'))
 p.get_pixmap(matrix=pdf.Matrix(.66,.66)).save(out/(name+'-preview.png'))
head('01','Flujo de acceso y actividad académica','El sistema valida la identidad, consulta el rol y limita cada operación según la matrícula y la materia asignada.')
box(46,174,112,42,'Inicio',wine,'FCEFF2',True)
box(197,163,210,64,'Ingresar correo o cédula|y contraseña')
path([(158,195),(197,195)]);path([(407,195),(448,195)])
p.draw_polyline([(448,195),(545,143),(642,195),(545,247),(448,195)],color=col(gold),fill=col('FFF6E4'),width=1.5)
txt(545,191,'¿Sesión y perfil|válidos?',14,gold,True,True)
path([(642,195),(729,195)]);txt(680,185,'No',13,gold,True)
box(729,168,212,54,'Denegar el acceso|y permitir otro intento',gold)
path([(941,195),(985,195),(985,263),(300,263),(300,227)])
path([(545,247),(545,287)]);txt(553,281,'Sí',13,teal,True)
box(446,287,198,38,'Consultar el rol',wine,'FCEFF2',True)
path([(545,325),(545,345),(215,345),(215,367)]);path([(545,345),(985,345),(985,367)]);path([(600,345),(600,367)])
for x,c,title,items in [(215,teal,'Estudiante',['Abrir una materia inscrita|y registrar el acceso','Consultar materiales o actividades|y registrar la visualización','Entregar una tarea o responder|un cuestionario','Consultar la nota, los comentarios|y las notificaciones']),(600,blue,'Docente',['Seleccionar una materia asignada|y organizar los temas','Publicar materiales, tareas|y cuestionarios','Revisar entregas y guardar|la nota con sus comentarios','Consultar el seguimiento y|las calificaciones del grupo']),(985,wine,'Administración',['Gestionar usuarios, materias|y matrículas','Supervisar contenidos y consultar|el seguimiento por materia','Verificar y resolver solicitudes|de cambio de credenciales','Revisar avisos y registros|de auditoría'])]:
 rect(x-165,367,330,36,c,c);txt(x,390,title,16,'FFFFFF',True,True)
 for i,s in enumerate(items):
  y=421+i*72;path([(x,y-18),(x,y)],c);box(x-151,y,302,54,s,c)
 path([(x,691),(x,724)],c,False)
path([(215,724),(985,724)],line,False);path([(600,724),(600,745)])
box(505,745,190,36,'Cerrar sesión',wine,'FCEFF2',True)
path([(449,592),(412,592),(412,664),(366,664)],blue,True,True);txt(376,637,'Aviso',11,blue,True)
txt(44,817,'Al calificar una tarea, la base de datos guarda la nota, crea el aviso y registra la auditoría en la misma transacción.',13,muted)
finish('flujo')
head('02','Modelo entidad–relación del aula virtual','Selección de las tablas académicas y de cuenta. Los nombres de tablas y campos corresponden al esquema de Supabase.')
def entity(x,y,title,fields,c):
 w=240;h=32+len(fields)*19+12
 rect(x,y,w,h);rect(x,y,w,31,c,c);txt(x+12,y+21,title,15,'FFFFFF',True)
 for i,f in enumerate(fields):txt(x+12,y+51+i*19,f,13,ink)
 return h
# Las referencias repetidas a perfiles y materias se indican por código para evitar cruces.
entity(45,159,'auth.users',['PK   id','email'],wine)
entity(45,288,'profiles   [P]',['PK / FK   id > auth.users','role, full_name, id_card','email, phone, avatar_url'],wine)
entity(45,452,'profile_requests',['PK   id','FK   user_id > P','field_name, new_value, status'],wine)
entity(45,576,'notifications',['PK   id','FK   user_id > P','title, message, read'],wine)
entity(45,700,'audit_logs',['PK   id','FK   user_id > P (opcional)','action, entity, entity_id, details'],wine)
entity(335,159,'classes   [C]',['PK   id','FK   instructor_id > P','title, description'],blue)
entity(335,314,'lessons',['PK   id','FK   class_id > C','lapso, title'],blue)
entity(335,469,'materials',['PK   id','FK   lesson_id > lessons','title, type, url'],blue)
entity(335,624,'subject_enrollments',['PK   id','FK   student_id > P','FK   class_id > C','UQ   estudiante + materia'],teal)
entity(625,159,'grades',['PK   id','FK   student_id, teacher_id > P','FK   class_id > C','score, term, partial_scores'],gold)
entity(625,314,'tasks   [T]',['PK   id','FK   class_id > C','FK   lesson_id > lessons','type, title, points, due_date'],blue)
entity(625,489,'task_submissions',['PK   id','FK   task_id > T','FK   student_id > P','score, feedback, file_url','UQ   tarea + estudiante'],gold)
entity(625,672,'quiz_attempts',['PK   id','FK   quiz_id > T','FK   student_id > P','score, answers_data','UQ   cuestionario + estudiante'],gold)
entity(915,159,'student_class_access',['PK / FK   student_id > P','PK / FK   class_id > C','first_access_at, last_access_at','access_count'],teal)
entity(915,314,'student_item_views',['PK / FK   student_id > P','PK   item_id, item_type','FK   class_id > C','last_viewed_at, view_count'],teal)
entity(915,489,'classroom_reports',['PK   id','FK   student_id > P y auth.users','FK   class_id > C','item_id, issue_type, status'],teal)
for pts,x,y,l in [([(165,241),(165,288)],178,267,'1 a 0..1'), ([(455,260),(455,314)],466,291,'1 a N'), ([(455,415),(455,469)],466,446,'1 a N'), ([(575,364),(625,364)],584,354,'1 a N'), ([(745,434),(745,489)],758,467,'1 a N'), ([(865,395),(888,395),(888,717),(865,717)],872,653,'1:N'), ([(285,338),(309,338),(309,207),(335,207)],296,197,'1:N'), ([(285,365),(310,365),(310,684),(335,684)],296,675,'1:N'), ([(335,225),(322,225),(322,650),(335,650)],327,613,'')]:
 path(pts);txt(x,y,l,11,muted,True)
txt(915,652,'Cómo leer el modelo',17,ink,True)
txt(915,678,'El signo > indica el destino de la FK.|PK identifica la fila. FK enlaza tablas.|UQ indica una combinación única.|P, C y T remiten a las tablas marcadas.|Cada FK admite varias filas por origen,|salvo restricción de unicidad.|item_id se interpreta según item_type.|Puede apuntar a materials o tasks sin|una clave foránea directa.',12,muted)
finish('entidad-relacion')
doc.save(out/'Diagramas-aula.pdf',deflate=True,garbage=4)
