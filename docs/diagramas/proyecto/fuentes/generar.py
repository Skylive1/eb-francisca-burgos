"""Reconstruir desde esta carpeta con Python 3 y PyMuPDF. No requiere credenciales."""
from pathlib import Path
import pymupdf as pdf, xml.etree.ElementTree as X, math, re, zipfile, unicodedata, tempfile
root=Path(__file__).resolve().parent
out=root.parent
tmp=Path(tempfile.mkdtemp(prefix='diagramas-'))
ink='173449'; gray='445F70'; pale='F1F5F7'; wine='812540'; teal='00695E'; blue='215E90'; gold='925714'; steel='627A88'; white='FFFFFF'
tables={};links=[]
pk={'system_settings':['key'],'student_class_access':['student_id','class_id'],'student_item_views':['student_id','item_id','item_type']}
uq={'subject_enrollments':'student_id + class_id','task_submissions':'task_id + student_id','quiz_attempts':'quiz_id + student_id'}
types=dict(t='text',u='uuid',i='integer',z='timestamptz',j='jsonb',b='boolean',d='date',n='numeric')
for row in (root/'esquema.txt').read_text(encoding='utf8').splitlines():
 if not row:continue
 n,desc,fields=row.split('|');fs=[]
 for spec in fields.split():
  a,_,ref=spec.partition('>');k,_,typ=a.partition(':');opt=k.endswith('?');k=k.rstrip('?')
  fs.append((k,types[typ or 't'],opt,ref))
  if ref:
   for par in ref.split(','):links.append((par,n,k,opt))
 tables[n]=(desc,fs)
assert len(tables)==24 and len(links)==27
doc=pdf.open();mx=X.Element('mxfile',host='app.diagrams.net');toc=[];jump=[];frames={};errors=[]
def rgb(c):return tuple(int(c[i:i+2],16)/255 for i in (0,2,4))
def width(t,z,b=False):return pdf.get_text_length(t,fontname='hebo' if b else 'helv',fontsize=z)
def wrap(s,w,z,b=False):
 lines=[]
 for part in s.split('\n'):
  cur=''
  for t in part.split():
   if cur and width(cur+' '+t,z,b)>w:lines.append(cur);cur=''
   cur=(cur+' '+t).strip()
  lines.append(cur)
 return lines
def page(title,w=620,h=850,editable=True):
 global p,tree,boxes
 p=doc.new_page(width=w,height=h);boxes={};tree=None
 if editable:
  d=X.SubElement(mx,'diagram',name=title,id='page'+str(p.number))
  tree=X.SubElement(X.SubElement(d,'mxGraphModel',pageWidth=str(w),pageHeight=str(h),grid='0',page='1'),'root')
  X.SubElement(tree,'mxCell',id='0');X.SubElement(tree,'mxCell',id='1',parent='0')
def vertex(x,y,w,h,s,style):
 if tree is None:return ''
 i=str(len(tree));v=X.SubElement(tree,'mxCell',id=i,value=s,style=style,vertex='1',parent='1')
 X.SubElement(v,'mxGeometry',x=str(x),y=str(y),width=str(w),height=str(h),**{'as':'geometry'})
 boxes[i]=(x,y,w,h);return i
def label(x,y,w,h,s,z=12,c=ink,b=False,align='left',edit=True,shrink=False):
 lines=wrap(s,w,z,b)
 while shrink and (len(lines)*z*1.22>h or max(width(l,z,b) for l in lines)>w) and z>8:
  z-=.25;lines=wrap(s,w,z,b)
 if len(lines)*z*1.22>h+.6 or max(width(l,z,b) for l in lines)>w+.1:errors.append((p.number,s,z,w,h))
 for j,t in enumerate(lines):
  dx={'left':0,'center':(w-width(t,z,b))/2,'right':w-width(t,z,b)}[align]
  p.insert_text((x+dx,y+h/2+z*.34+(j-(len(lines)-1)/2)*z*1.22),t,fontname='hebo' if b else 'helv',fontsize=z,color=rgb(c))
 if edit:vertex(x,y,w,h,'\n'.join(lines),f'text;html=0;strokeColor=none;fillColor=none;align={align};verticalAlign=middle;fontSize={z};fontColor=#{c};fontStyle={int(b)};spacing=0;')
def rect(x,y,w,h,fill=white,stroke='C1CFD6',r=0):
 p.draw_rect((x,y,x+w,y+h),color=rgb(stroke),fill=rgb(fill),width=1,radius=r or None)
def box(x,y,w,h,s,c=ink,fill=white,z=13,b=False,kind='rect'):
 if kind=='diamond':
  pts=[(x+w/2,y),(x+w,y+h/2),(x+w/2,y+h),(x,y+h/2)]
  p.draw_polyline(pts,color=rgb(c),fill=rgb(fill),closePath=True,width=1.35)
  tw=w*.59;th=h*.53
 else:
  rect(x,y,w,h,fill,c,.48 if kind=='end' else .09);tw=w-20;th=h-10
 label(x+(w-tw)/2,y+(h-th)/2,tw,th,s,z,c,b,'center',False)
 style={'diamond':'rhombus;','end':'rounded=1;arcSize=100;','rect':'rounded=1;arcSize=12;'}[kind]
 return vertex(x,y,w,h,'\n'.join(wrap(s,tw,z,b)),style+f'html=0;whiteSpace=wrap;strokeColor=#{c};fillColor=#{fill};fontColor=#{c};fontSize={z};fontStyle={int(b)};spacing=3;')
def edge(a,b,pts,c=steel,dash=False,arrow=True,thick=1.35):
 p.draw_polyline(pts,color=rgb(c),width=thick,dashes='[5 4] 0' if dash else None)
 if arrow:
  (u,v),(x,y)=pts[-2:];ang=math.atan2(y-v,x-u)
  p.draw_polyline([(x-7*math.cos(ang+d),y-7*math.sin(ang+d)) for d in [-.45]]+[(x,y),(x-7*math.cos(ang+.45),y-7*math.sin(ang+.45))],color=rgb(c),width=thick)
 if tree is None or not a or not b:return
 def anchor(i,pt,prefix):
  x,y,w,h=boxes[i];return f'{prefix}X={(pt[0]-x)/w};{prefix}Y={(pt[1]-y)/h};{prefix}Perimeter=0;'
 style=f'edgeStyle=none;rounded=0;endArrow=open;strokeWidth={thick};strokeColor=#{c};dashed={int(dash)};'+anchor(a,pts[0],'exit')+anchor(b,pts[-1],'entry')
 v=X.SubElement(tree,'mxCell',id=str(len(tree)),edge='1',parent='1',source=a,target=b,style=style)
 g=X.SubElement(v,'mxGeometry',relative='1',**{'as':'geometry'})
 if len(pts)>2:
  arr=X.SubElement(g,'Array',**{'as':'points'})
  for x,y in pts[1:-1]:X.SubElement(arr,'mxPoint',x=str(x),y=str(y))
def rule(x,y,w,c='B9C9D1'):p.draw_line((x,y),(x+w,y),color=rgb(c),width=1)
def slug(s):return re.sub('[^a-z0-9]+','-',unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()).strip('-')
def foot(num,back=0):
 rule(36,806,548);label(36,813,455,16,'U.E.P. Francisca Elena Burgos   /   Sistema escolar   /   8 de diciembre de 2026',9,gray)
 label(500,813,84,16,num,10,wine,True,'right')
 if back is not None:jump.append((p.number,(488,806,588,837),back))
def heading(tag,title,sub,c=wine):
 label(36,24,548,16,tag.upper(),10,c,True)
 label(36,47,548,38,title,24,ink,True,shrink=True)
 label(36,87,548,21,sub,12,gray,shrink=True);rule(36,118,548,c)
def save_img(path,scale):p.get_pixmap(matrix=pdf.Matrix(scale,scale),alpha=False).save(path)

def lines(name):return [s.split('|') for s in (root/name).read_text(encoding='utf8').splitlines() if s]
web=lines('flujos.txt');tech=lines('operaciones.txt');review=lines('revision.txt')
assert len(review)==46 and len(web) in (7,8) and len(tech)==16
assert {n for row in tech for n in row[-1].split(' · ')}==set(tables)
assert all(not v[3] for n in ['school_news','school_events'] for v in tables[n][1])
def fresh():
 global doc,mx,toc,jump
 doc=pdf.open();mx=X.Element('mxfile',host='app.diagrams.net');toc=[];jump=[]
def finish(name,edit=True):
 for i,r,j in jump:doc[i].insert_link({'kind':pdf.LINK_GOTO,'from':pdf.Rect(r),'page':j,'to':pdf.Point(0,0)})
 if toc:doc.set_toc(toc)
 doc.save(out/(name+'.pdf'),garbage=4,deflate=True)
 if edit:X.ElementTree(mx).write(out/(name+'.drawio'),encoding='utf-8',xml_declaration=True)
def flowbook(rows,code,name):
 fresh();public=code=='P';c=teal if public else blue
 tag='Portal y API   /   Producción' if public else 'Anexo   /   Prueba SQL por rol'
 title='Flujos verificados del portal y sus API' if public else 'Operaciones probadas en Supabase'
 scope='Cada ficha termina en el último paso observado en el sitio publicado, sin iniciar sesión con una cuenta válida.' if public else 'Se usaron identidades temporales dentro de transacciones revertidas. Cada ficha describe operaciones de base de datos. La interfaz privada queda pendiente.'
 page('Índice',editable=False);toc.append([1,title,1]);heading(tag,title,'Francisca Elena Burgos    /    Verificación del 8 de diciembre de 2026',c)
 label(36,136,548,64,scope,15,ink)
 for i,row in enumerate(rows,1):
  y=225+(i-1)*(48 if public else 29)
  label(36,y,45,28,f'{code}{i:02}',13,c,True);label(86,y,488,28,row[0],14,ink,True)
  if public:label(86,y+26,488,19,row[1],11,gray)
  jump.append((0,(36,y,584,y+28),i))
 label(36,626 if public else 703,548,79,'El modelo público muestra únicamente las dos tablas consultadas por la portada. Las operaciones internas con respaldo SQL se documentan por separado. Consulte la revisión de las 46 fichas anteriores para conocer fallos y exclusiones.' if public else 'Un resultado SQL satisfactorio puede coexistir con un fallo de la pantalla. Las fichas describen los permisos y los datos comprobados. Todas las filas de ensayo se descartaron.',13,gray)
 label(36,734 if public else 778,548,22,'Seleccione un título para abrir la ficha. El enlace al pie vuelve al índice.',11,c,True)
 foot('Índice',None)
 for i,row in enumerate(rows,1):
  key=f'{code}{i:02}';title,actor,*steps,note,data=row
  page(key+' '+title);toc.append([1,key+'   '+title,i+1]);heading(key+'   /   '+tag,title,actor,c)
  graph=['flowchart TD'];ids={};pos={}
  def node(k,x,y,w,h,s,kind='rect'):
   color=gold if kind=='diamond' else c
   ids[k]=box(x,y,w,h,s,color,'FFF6E6' if kind=='diamond' else pale if kind=='end' else white,13,kind!='rect',kind)
   pos[k]=(x+w/2,y,y+h)
   a,b={'rect':('[',']'),'diamond':('{','}'),'end':('([','])')}[kind]
   graph.append('  '+k+a+'"'+s+'"'+b)
  def arrow(u,v,pts=None,lab=''):
   edge(ids[u],ids[v],pts or [(pos[u][0],pos[u][2]),(pos[v][0],pos[v][1])])
   graph.append('  '+u+' -->'+('|'+lab+'|' if lab else '')+' '+v)
  node('I',221,140,178,33,'Inicio','end')
  if len(steps)==9:
   a,b,q,l,d,e,r,f,h=steps
   node('A',121,198,378,53,a);node('B',121,277,378,53,b);node('D',154,357,312,113,q,'diamond')
   arrow('I','A');arrow('A','B');arrow('B','D')
   for j,(x,lab,one,two) in enumerate([(162,l,d,e),(458,r,f,h)]):
    u,v='U'+str(j),'V'+str(j);node(u,x-124,508,248,61,one);node(v,x-124,599,248,67,two,'end')
    elbow=93 if not j else 527
    arrow('D',u,[(154 if not j else 466,413.5),(elbow,413.5),(elbow,483),(x,483),(x,508)],lab)
    label(101 if not j else 397,443,122,20,lab,12,gold,True,'left' if not j else 'right');arrow(u,v)
  else:
   prev='I';gap=485/len(steps)
   for j,s in enumerate(steps):
    k='S'+str(j);node(k,85,202+j*gap,450,gap-29,s,'end' if j==len(steps)-1 else 'rect');arrow(prev,k);prev=k
  rule(36,689,548);label(36,699,548,20,'Alcance de la prueba',11,c,True)
  label(36,722,548,44,note,11.5,ink,shrink=True);label(36,770,548,25,data,10.6,gray,shrink=True)
  foot('Índice   /   '+key)
  path=tmp/(key+'-'+slug(title));save_img(path.with_suffix('.png'),2.5)
  path.with_suffix('.mmd').write_text('%% '+tag+' · '+title+'\n%% '+note+'\n'+'\n'.join(graph)+'\n',encoding='utf8')
 finish(name)
 for i in range(1,len(doc)):
  one=pdf.open();one.insert_pdf(doc,from_page=i,to_page=i,links=False)
  one.save(tmp/(f'{code}{i:02}-'+slug(rows[i-1][0])+'.pdf'),garbage=4,deflate=True)
 assert [v['page'] for v in doc[0].get_links()]==list(range(1,len(doc)))
 assert all([v['page'] for v in doc[i].get_links()]==[0] for i in range(1,len(doc)))
flowbook(web,'P','Flujos-por-modulo')
flowbook(tech,'S','Operaciones-SQL')
def poster(name,subset):
 save_img(out/(name+'.png'),2)
 (out/(name+'.svg')).write_text(p.get_svg_image(text_as_path=False),encoding='utf8')
 finish(name)
 def ident(n):return n.replace('.','_')
 mer=['erDiagram']
 for a,b,k,o in links:
  if a in subset and b in subset:mer.append('  '+ident(a)+' '+('|o' if o else '||')+('--' if k in pk.get(b,['id']) else '..')+('o|' if b=='profiles' else 'o{')+' '+ident(b)+' : "'+k+'"')
 for n in subset:
  mer.append('  '+ident(n)+' {')
  for k,t,o,ref in tables[n][1]:
   flags=','.join(x for x,v in [('PK',k in pk.get(n,['id'])),('FK',ref)] if v)
   mer.append('    '+t+' '+k+' '+flags+' "'+('opcional' if o else 'obligatorio')+'"')
  mer.append('  }')
 (out/(name+'.mmd')).write_text('\n'.join(mer)+'\n',encoding='utf8')
fresh();page('Lectura pública',1000,720)
label(44,27,912,22,'FRANCISCA ELENA BURGOS    /    PORTAL PÚBLICO    /    08.12.2026',13,teal,True)
label(44,65,912,46,'Modelo entidad-relación de la portada pública',28,ink,True)
label(44,121,912,54,'La portada consulta dos tablas independientes. Ambas respondieron a la lectura pública. La aplicación combina sus resultados en pantalla. El catálogo no declara una clave foránea entre ellas.',16,gray)
for j,n in enumerate(['school_news','school_events']):
 x=44+j*468;rect(x,213,444,304,pale,teal,.04)
 label(x+22,229,395,33,n,21,teal,True,edit=False)
 desc,fields=tables[n];label(x+22,268,395,25,desc,14,ink,edit=False)
 body=[]
 for i,(k,t,o,r) in enumerate(fields):
  field=k+('?' if o else '')+('   PK' if k=='id' else '')
  label(x+22,306+24*i,222,22,field,14,ink,k=='id',edit=False);label(x+260,306+24*i,150,22,t,14,gray,edit=False);body.append(field+'     '+t)
 vertex(x,213,444,304,n+'\n'+desc+'\n\n'+'\n'.join(body),'rounded=1;html=0;align=left;spacingLeft=20;fontSize=17;strokeColor=#00695E;fillColor=#F1F5F7;')
label(44,529,910,22,'PK identifica cada registro. El signo ? indica que el campo admite valores nulos.',13,gray)
label(44,568,912,27,'Por qué no aparecen más tablas',17,wine,True)
label(44,601,907,81,'Las páginas informativas usan contenido del sitio. El primer paso de inscripción todavía no escribe una fila. Rechazar credenciales y redirigir a visitantes sin sesión tampoco demuestra una lectura de perfiles. El modelo técnico separado muestra las relaciones comprobadas en Supabase, incluidas las del aula.',15,ink)
poster('Modelo-general',['school_news','school_events'])


# Modelo completo. Cada línea va desde la tabla referenciada hasta la dependiente.
fresh();nodes={};seen=set()
page('Anexo técnico',1900,1500)
label(46,28,1780,21,'U.E.P. FRANCISCA ELENA BURGOS    /    ARQUITECTURA DE DATOS    /    08.12.2026',15,wine,True)
label(46,61,1780,50,'Modelo entidad-relación del proyecto   /   Operaciones verificadas',38,ink,True)
label(46,116,1800,26,'24 entidades incluidas en pruebas SQL con roles simulados. Sin validación de los paneles privados. Cada flecha va del registro de origen a la tabla que contiene la clave foránea.',18,gray)
rule(46,157,1808,wine)
def card(n,x,y,w,h,c,lines,alias=None):
 # Un único nodo editable agrupa nombre y claves. El PDF distingue ambos niveles por color.
 rect(x,y,w,h,white,c,.08)
 label(x+14,y+6,w-28,26,n,17,c,True,edit=False)
 label(x+14,y+34,w-28,h-41,lines,14,ink,edit=False,shrink=True)
 key=alias or n
 nodes[key]=vertex(x,y,w,h,n+'\n'+lines,f'rounded=1;arcSize=8;html=0;whiteSpace=wrap;align=left;spacingLeft=12;fontSize=15;fontColor=#{c};strokeColor=#{c};fillColor=#FFFFFF;')
def link(a,b,pts,c,keys):
 edge(nodes[a],nodes[b],pts,c,thick=1.75)
 for k in keys.split():seen.add((a.split('@')[0],b,k))
card('auth.users',46,190,295,76,wine,'PK  id     ·     Identidad de acceso')
card('profiles',433,472,235,176,wine,'PK / FK  id\n\nUn perfil por cuenta como máximo. El rol distingue estudiante, docente y administración.')
card('classes',1214,480,209,151,blue,'PK  id\nFK  instructor_id?\n\nMateria asignada a un perfil docente.')
link('auth.users','profiles',[(341,228),(550,228),(550,472)],wine,'id')
label(559,245,118,40,'1 cuenta\n0 o 1 perfil',14,wine)
link('profiles','classes',[(626,472),(626,423),(691,423),(691,175),(1318,175),(1318,480)],wine,'instructor_id')
label(1030,179,270,24,'Docente de la materia',14,wine,True,'right')
left=[('profile_requests','FK  user_id?'),('notifications','FK  user_id?'),('audit_logs','FK  user_id?'),('wellness_reports','FK  student_id?'),('transactions','FK  student_id')]
for j,(n,fields) in enumerate(left):
 y=315+144*j;card(n,46,y,295,90,wine,'PK  id     ·     '+tables[n][0]+'\n'+fields)
 link('profiles',n,[(433,550),(386,550),(386,y+45),(341,y+45)],wine,' '.join(k for a,b,k,o in links if a=='profiles' and b==n))
card('auth.users',788,202,306,65,wine,'Misma cuenta del extremo izquierdo',alias='auth.users@2')
mid=[('classroom_reports','PK  id\nFK  student_id? y class_id?\nEl alumno referencia a cuenta y perfil.'),
 ('subject_enrollments','PK  id\nFK  student_id? y class_id?\nUQ  estudiante + materia'),
 ('student_class_access','PK / FK  student_id y class_id\nUna fila por estudiante y materia.'),
 ('student_item_views','PK / FK  student_id\nPK  item_id e item_type     ·     FK  class_id\nUna fila por estudiante, recurso y tipo.'),
 ('grades','PK  id\nFK  student_id, teacher_id? y class_id?\nNota consolidada por período.')]
for j,(n,fields) in enumerate(mid):
 y=300+141*j;card(n,788,y,306,109,teal,fields)
 for parent,pts,c in [('profiles',[(668,568),(739,568),(739,y+55),(788,y+55)],wine),('classes',[(1214,565),(1151,565),(1151,y+55),(1094,y+55)],blue)]:
  link(parent,n,pts,c,' '.join(k for a,b,k,o in links if a==parent and b==n))
link('auth.users@2','classroom_reports',[(941,267),(941,300)],wine,'student_id')
card('lessons',1531,207,322,94,blue,'PK  id     ·     FK  class_id?\nTema dentro de un lapso.')
card('materials',1531,374,322,94,blue,'PK  id     ·     FK  lesson_id?\nArchivo o enlace de estudio.')
card('tasks',1531,583,322,116,blue,'PK  id\nFK  class_id? y lesson_id?\nTareas y cuestionarios comparten tabla.')
link('classes','lessons',[(1423,516),(1456,516),(1456,254),(1531,254)],blue,'class_id')
link('classes','tasks',[(1423,589),(1478,589),(1478,638),(1531,638)],blue,'class_id')
link('lessons','materials',[(1692,301),(1692,374)],blue,'lesson_id')
link('lessons','tasks',[(1813,301),(1813,339),(1873,339),(1873,546),(1813,546),(1813,583)],blue,'lesson_id')
for j,(n,k,title) in enumerate([('task_submissions','task_id','Entrega y comentarios'),('quiz_attempts','quiz_id','Respuestas y aciertos')]):
 y=769+j*145;card(n,1531,y,322,112,gold,f'PK  id     ·     {title}\nFK  student_id y {k}\nUQ  estudiante + actividad')
 link('profiles',n,[(455,648),(455,687),(411,687),(411,1047),(1480,1047),(1480,y+56),(1531,y+56)],wine,'student_id')
 if not j:pts=[(1692,699),(1692,y)]
 else:pts=[(1804,699),(1804,731),(1873,731),(1873,y+56),(1853,y+56)]
 link('tasks',n,pts,blue,k)
assert seen=={(a,b,k) for a,b,k,o in links},(seen,links)
label(433,733,227,25,'Lectura de las claves',16,wine,True)
label(433,766,226,157,'PK identifica la fila.\nFK enlaza con otra tabla.\nUQ exige una combinación única.\nEl signo ? admite valores nulos. Sin él, la referencia es obligatoria.',15,gray)
label(1205,715,240,26,'Cardinalidad',16,blue,True)
label(1205,751,230,154,'Cada origen admite de cero a muchas filas relacionadas, salvo cuenta y perfil. Una línea puede reunir varias claves hacia el mismo origen. El diccionario separa cada campo.',15,gray)
rule(46,1076,1807)


label(46,1090,1800,33,'Tablas independientes incluidas en las pruebas',24,ink,True)
label(46,1128,1800,23,'Estas seis tablas no tienen claves foráneas declaradas. Una inscripción al plantel y la matrícula en una materia son operaciones distintas.',16,gray)
stand=[n for n in tables if n not in nodes];assert len(stand)==6
for j,n in enumerate(stand):card(n,46+j%3*604,1172+j//3*98,578,83,steel,'PK  '+', '.join(pk.get(n,['id']))+'     ·     '+tables[n][0])
label(46,1380,1808,27,'Límites del modelo técnico',18,wine,True)
label(46,1413,1790,63,'Las pruebas usaron roles simulados y se revirtieron. La clave del docente se especifica en las consultas. La configuración de períodos regula la escritura de notas sin crear una clave foránea. Se probó el registro y el cambio de estado de movimientos financieros. item_id y entity_id son referencias de la aplicación sin clave foránea al objeto indicado.',16,gray)
poster('Modelo-tecnico',list(tables))
fresh();names=list(tables);num=math.ceil(len(names)/4)


for i in range(num):
 page('Campos',1000,770,False)
 label(30,15,920,34,f'Anexo SQL     /     Diccionario de datos     /     {i+1} de {num}',23,ink,True)
 label(30,52,945,22,'PK identifica la fila. Varios campos PK forman una sola clave. FK indica la tabla destino y siempre apunta a id. El signo ? permite NULL.',12,gray)
 toc.append([1,'Campos '+str(i*4+1)+' a '+str(min(i*4+4,len(names))),p.number+1])
 for j,n in enumerate(names[i*4:i*4+4]):
  desc,fields=tables[n];x=30+j%2*475;y=85+j//2*323
  toc.append([2,n,p.number+1])
  rect(x,y,462,310);rect(x,y,462,51,pale,pale)
  label(x+12,y+4,435,22,n,16,teal,True)
  label(x+12,y+26,435,20,desc+(' · selección de campos de identidad' if n=='auth.users' else ''),11,gray)
  for k0,(k,t,o,ref) in enumerate(fields):
   yy=y+55+k0*15
   label(x+12,yy,174,15,k+('?' if o else ''),10.8)
   label(x+190,yy,95,15,t,10.6,gray)
   label(x+287,yy,169,15,('PK   ' if k in pk.get(n,['id']) else '')+('FK  '+ref.replace(',',', ') if ref else ''),10.3,wine,True)
  if n in uq:label(x+12,y+281,433,18,'Combinación única    '+uq[n],11,blue,True)
 label(30,735,940,17,'Francisca Elena Burgos     /     08.12.2026     /     Los nombres sin prefijo pertenecen a public. Consulte la última página para las restricciones repetidas.',10,gray)


page('Notas',1000,770,False);toc.append([1,'Cómo interpretar las claves',p.number+1])
label(36,24,920,42,'Cómo interpretar las claves',26,ink,True)
notes=[
 ('Dos alcances',f'El modelo público solo usa school_news y school_events. El anexo técnico reúne {len(tables)} entidades y {len(links)} referencias distintas de las operaciones SQL verificadas. Los campos describen la estructura de esas tablas. No se probó cada columna. De auth.users se muestran únicamente id y email.'),
 ('Identidad y cardinalidad','Un perfil corresponde a una cuenta. Cada cuenta admite como máximo un perfil. Para las demás referencias, una fila de origen admite cero o muchas filas dependientes. El signo ? indica que la clave foránea admite NULL. Las claves primarias compuestas se leen en conjunto.'),
 ('Incidencias del aula','classroom_reports.student_id referencia a profiles y a auth.users. Las dos restricciones sobre class_id apuntan a classes con acciones de borrado distintas, SET NULL y CASCADE. El diagrama agrupa el mismo vínculo. No se probó el borrado.'),
 ('Actividades y entregas','tasks.lesson_id repite su referencia a lessons. En task_submissions y quiz_attempts se repite la restricción de unicidad por actividad y estudiante. Los cuestionarios se almacenan en tasks. La nota por período pertenece a grades.'),
 ('Lectura del plano','Las flechas parten de la tabla referenciada. Una línea puede reunir varios campos. auth.users se repite visualmente para evitar cruces. Las fuentes Mermaid separan las referencias por campo. Los identificadores sin clave foránea no generan líneas.'),
 ('Evidencia','Las fichas P documentan pruebas sin sesión en el sitio publicado. Las fichas S documentan operaciones aisladas bajo roles de PostgreSQL. Consulte la revisión para conocer los límites de las pruebas antes de interpretar un flujo como disponible en la interfaz.')]
for j,(t,s) in enumerate(notes):
 y=84+j*110;label(36,y,920,23,t,16,wine,True);label(36,y+22,915,76,s,14,ink)
finish('Diccionario-de-datos',False)
fresh();page('Resultados',editable=False);toc.append([1,'Resultado y criterio',1])
heading('Auditoría funcional    /    08.12.2026','Qué funciona y hasta dónde se probó','U.E.P. Francisca Elena Burgos    /    Revisión del código d2434be y del sitio publicado')
summary=[
 (f'{len(web)} recorridos públicos y {len(tech)} fichas de base de datos','Se verificaron pasos del sitio y de sus API. Las pruebas de Supabase usaron roles simulados y se revirtieron. Sin cuentas de ensayo, la navegación privada y los recorridos completos de cada perfil siguen pendientes.'),
 ('Funciones públicas','GET /api/news volvió a responder 200 con JSON. Contacto y Admisiones rechazan datos incompletos con 400. Admisiones distingue el registro del aviso y evita pedir una segunda solicitud cuando el correo falla.'),
 ('Correo del colegio','Contacto prepara la plantilla original de EmailJS. La prueba desde servidor recibió 403 antes del envío. El sitio usa el navegador. Quedan pendientes el envío por esa vía y la recepción en el buzón.'),
 ('Listado de materias','Mis clases y Control Clases indican la clave del instructor. La consulta ya no devuelve PGRST201. Sin sesión, la base deniega la lectura privada con 401. Se requiere una cuenta para comprobar la pantalla completa.'),
 ('Configuración de lapsos','Se probaron cinco políticas en producción. Administración puede cambiar los períodos. El docente puede consultarlos y queda bloqueado al cerrar un lapso. El estudiante conserva sus notas. Los tres períodos quedaron abiertos.'),
 ('Cómo leer las páginas siguientes','Se mantienen los números de las 46 fichas anteriores. Web y Parcial remiten a los tramos comprobados. Base señala evidencia SQL. Local, Mixto, Sin ruta y Pendiente explican las limitaciones de cada operación.')]
for j,(t,s) in enumerate(summary):
 y=136+109*j;label(36,y,548,22,t,14,wine if j in [2,3,4] else teal,True);label(36,y+25,548,70,s,12,ink,shrink=True)
foot('1 / 7',None)
for i in range(6):
 a=i*8;b=min(a+8,len(review));title=f'Fichas anteriores {a+1:02} a {b:02}'
 page(title,editable=False);toc.append([1,title,p.number+1])
 heading('Revisión de cobertura   /   evidencia por proceso',title,'P remite al portal. S remite al anexo SQL. Los números antiguos se mantienen solo en esta revisión.')
 for j,(title,status,s) in enumerate(review[a:b]):
  y=134+82*j;rule(36,y,548)
  label(36,y+5,33,22,f'{a+j+1:02}',12,gray,True)
  label(69,y+5,394,22,title,13,ink,True,shrink=True)
  label(460,y+5,122,22,status,12,wine if status=='Fallo' else teal if status in ['Web','Parcial'] else blue,True,'right')
  label(69,y+27,511,45,s,11.7,gray,shrink=True)
 foot(f'{i+2} / 7',None)
finish('Verificacion',False)
assert not errors,errors
for name,count in [('Modelo-general',1),('Modelo-tecnico',1),('Flujos-por-modulo',len(web)),('Operaciones-SQL',len(tech))]:
 pages=X.parse(out/(name+'.drawio')).getroot()
 assert len(pages)==count
 for d in pages:
  ids={v.get('id') for v in d.iter('mxCell') if v.get('vertex')}
  for e in d.iter('mxCell'):
   if e.get('edge'):assert {e.get('source'),e.get('target')}<=ids
with zipfile.ZipFile(out/'Diagramas.zip','w',zipfile.ZIP_DEFLATED) as z:
 for f in sorted(tmp.iterdir()):z.write(f,('Portal/' if f.name.startswith('P') else 'Anexo-SQL/')+f.suffix[1:]+'/'+f.name)
 for f in sorted(out.iterdir()):
  if f.suffix in ['.pdf','.drawio','.png','.svg','.mmd','.md']:z.write(f,f.name)
 for f in sorted(root.iterdir()):
  if f.suffix in ['.txt','.py','.sql','.mjs']:z.write(f,'fuentes/'+f.name)
with zipfile.ZipFile(out/'Diagramas.zip') as z:
 assert z.testzip() is None
 assert sum(n.startswith(('Portal/','Anexo-SQL/')) for n in z.namelist())==3*(len(web)+len(tech))
print(len(web),'web,',len(tech),'SQL,',len(tables),'entidades técnicas,',len(links),'referencias,',len(review),'fichas revisadas')
