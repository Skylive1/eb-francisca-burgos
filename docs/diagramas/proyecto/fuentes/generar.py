"""Reconstruir desde esta carpeta con Python 3 y PyMuPDF. No requiere credenciales."""
from pathlib import Path
import pymupdf as pdf, xml.etree.ElementTree as X, math, re, zipfile, unicodedata, tempfile
root=Path(__file__).resolve().parent
out=root.parent
tmp=Path(tempfile.mkdtemp(prefix='diagramas-'))
ink='173449'; gray='445F70'; pale='F1F5F7'; wine='812540'; teal='00695E'; blue='215E90'; gold='925714'; steel='627A88'; white='FFFFFF'
cols=[wine,blue,teal,'654785',wine,gold,'535D70',blue]
groups=[];flows=[]
for s in (root/'flujos.txt').read_text(encoding='utf8').splitlines():
 if s.startswith('#'):groups.append(s[1:])
 elif s:flows.append((len(groups)-1,*s.split('|')))
assert all(len(f)==17 for f in flows)
tables={};links=[]
pk={'student_class_access':['student_id','class_id'],'student_item_views':['student_id','item_id','item_type'],'system_settings':['key'],'aula_private.login_limits':['key_hash']}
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
assert len(tables)==32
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
# Índice enlazado, con los títulos agrupados según la navegación y los servicios.
page('Índice',editable=False);toc.append([1,'Índice de módulos',1])
heading('Documentación del sistema   /   01','Flujos de la plataforma escolar','52 procesos agrupados en ocho áreas. Seleccione un título para abrir su diagrama.')
for col,gs in enumerate(([0,1,2],[3,4,5,6,7])):
 x=36+col*279;y=135
 for g in gs:
  label(x,y,268,19,groups[g],12,cols[g],True);y+=23
  for i,f in enumerate(flows,1):
   if f[0]!=g:continue
   label(x,y,24,16,f'{i:02}',9,cols[g],True);label(x+24,y,245,16,f[1],10.2,shrink=True)
   jump.append((0,(x,y,x+269,y+16),i));y+=17.4
  y+=8
 assert y<807,y
label(36,733,258,53,'El rombo indica una decisión. Cada rama termina en el resultado de esa operación. El número al pie devuelve al índice.',10.5,gray)
foot('Índice',None)
for i,(g,title,actor,src,data,s1,s2,q,l,a,b,e,r,d,f,h,note) in enumerate(flows,1):
 c=cols[g];name=f'{i:02}-{slug(title)}';page(f'{i:02} {title}')
 if i==1 or flows[i-2][0]!=g:toc.append([1,groups[g],i+1])
 toc.append([2,title,i+1])
 heading(f'F{i:02}   /   {groups[g]}',title,actor,c)
 start=box(250,136,120,30,'Inicio',c,'F6F8FA',12,True,'end')
 one=box(128,187,364,54,s1,c);two=box(128,262,364,54,s2,c)
 dec=box(177,337,266,110,q,gold,'FFF6E6',12.6,True,'diamond')
 for u,v,y,y2 in [(start,one,166,187),(one,two,241,262),(two,dec,316,337)]:edge(u,v,[(310,y),(310,y2)])
 for x,lab,first,second,end,side in [(162,l,a,b,e,177),(458,r,d,f,h,443)]:
  a1=box(x-126,467,252,70,first,c,white,12.6);a2=box(x-126,560,252,70,second,c,white,12.6)
  fin=box(x-121,655,242,42,end,c,'F0F5F7',11.6,True,'end')
  elbow=105 if x<310 else 515
  edge(dec,a1,[(side,392),(elbow,392),(elbow,445),(x,445),(x,467)])
  label(elbow-44,402,40,19,lab,12,gold,True,'right') if x<310 else label(elbow+5,402,40,19,lab,12,gold,True)
  edge(a1,a2,[(x,537),(x,560)]);edge(a2,fin,[(x,630),(x,655)])
 label(36,708,548,42,note,10.8,ink,shrink=True)
 label(36,756,50,16,'Datos',9.7,c,True);label(90,756,494,16,data,10,gray,shrink=True)
 label(36,777,50,16,'Código',9.7,c,True);label(90,777,494,16,src,10,gray,shrink=True)
 foot(f'Índice   /   {i:02}')
 save_img(tmp/(name+'.png'),2.6)
 (tmp/(name+'.mmd')).write_text(f'flowchart TD\n I([Inicio]) --> A["{s1}"] --> B["{s2}"] --> D{{"{q}"}}\n D -->|{l}| L["{a}"] --> M["{b}"] --> E(["{e}"])\n D -->|{r}| R["{d}"] --> S["{f}"] --> F(["{h}"])\n',encoding='utf8')
for i,rect0,j in jump:doc[i].insert_link({'kind':pdf.LINK_GOTO,'from':pdf.Rect(rect0),'page':j,'to':pdf.Point(0,0)})
doc.set_toc(toc);doc.save(out/'Flujos-por-modulo.pdf',garbage=4,deflate=True)
X.ElementTree(mx).write(out/'Flujos-por-modulo.drawio',encoding='utf-8',xml_declaration=True)
print('flujos',len(flows),'avisos',errors,flush=True)
# Modelo completo. Cada línea va desde la tabla referenciada hasta la dependiente.
doc=pdf.open();mx=X.Element('mxfile',host='app.diagrams.net');nodes={};seen=set()
page('Modelo general',1900,1620)
label(46,28,1780,21,'U.E.P. FRANCISCA ELENA BURGOS    /    ARQUITECTURA DE DATOS    /    08.12.2026',15,wine,True)
label(46,61,1780,50,'Modelo entidad-relación general',38,ink,True)
label(46,116,1800,26,'30 tablas de public, una de aula_private y la identidad de auth.users. Cada flecha va del registro de origen a la tabla que contiene la clave foránea.',18,gray)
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
card('profiles',433,472,235,176,wine,'PK / FK  id\n\nUn perfil por cuenta como máximo. El rol distingue estudiante, docente, administración y cafetín.')
card('classes',1214,480,209,151,blue,'PK  id\nFK  instructor_id?\n\nMateria asignada a un perfil docente.')
link('auth.users','profiles',[(341,228),(550,228),(550,472)],wine,'id')
label(559,245,118,40,'1 cuenta\n0 o 1 perfil',14,wine)
link('profiles','classes',[(626,472),(626,423),(691,423),(691,175),(1318,175),(1318,480)],wine,'instructor_id')
label(1030,179,270,24,'Docente de la materia',14,wine,True,'right')
left=[('profile_requests','FK  user_id?'),('notifications','FK  user_id?'),('audit_logs','FK  user_id?'),('wellness_reports','FK  student_id?'),('transactions','FK  student_id'),('qr_access_logs','FK  student_id? y scanner_id?'),('challenges','FK  winner_1?, winner_2? y winner_3?')]
for j,(n,fields) in enumerate(left):
 y=294+108*j;card(n,46,y,295,90,wine,'PK  id     ·     '+tables[n][0]+'\n'+fields)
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
label(46,1090,1800,33,'Tablas sin claves foráneas declaradas',24,ink,True)
label(46,1128,1800,23,'La coincidencia de nombres, cédulas, enlaces o categorías no establece una relación física entre filas.',16,gray)
stand=[n for n in tables if n not in nodes];assert len(stand)==12
for j,n in enumerate(stand):
 x=46+(j%4)*458;y=1175+(j//4)*105
 card(n,x,y,432,83,steel,'PK  '+pk.get(n,['id'])[0]+'     ·     '+tables[n][0])
label(46,1504,1808,27,'Referencias lógicas que no se dibujan como claves foráneas',17,teal,True)
label(46,1540,1790,47,'student_item_views.item_id apunta a materials o tasks según item_type. classroom_reports.item_id identifica el recurso reportado. audit_logs.entity y entity_id describen el objeto de una acción. El diccionario detalla las claves repetidas en PostgreSQL y los datos que se conservan fuera del esquema.',16,gray)
save_img(out/'Modelo-general.png',2)
(out/'Modelo-general.svg').write_text(p.get_svg_image(text_as_path=False),encoding='utf8')
doc.save(out/'Modelo-general.pdf',deflate=True,garbage=4)
# Fuente Mermaid con cardinalidades y tipos. Los nombres con esquema usan un identificador sin punto.
def ident(n):return n.replace('.','_')
mer=['erDiagram']
for a,b,k,o in links:
 mer.append('  '+ident(a)+' '+('|o' if o else '||')+('--' if k in pk.get(b,['id']) else '..')+('o|' if b=='profiles' else 'o{')+' '+ident(b)+' : "'+k+'"')
for n,(desc,fields) in tables.items():
 mer.append('  '+ident(n)+' {')
 for k,t,o,ref in fields:
  flags=','.join(x for x,v in [('PK',k in pk.get(n,['id'])),('FK',ref)] if v)
  mer.append('    '+t+' '+k+' '+flags+' "'+('opcional' if o else 'obligatorio')+'"')
 mer.append('  }')
(out/'Modelo-general.mmd').write_text('\n'.join(mer)+'\n',encoding='utf8')

# El mapa lógico mantiene separadas las dependencias de código y las restricciones SQL.
doc=pdf.open();toc=[]
page('Datos relacionados por la aplicación',1000,770)
mx[-1].set('id','logical')
label(34,22,920,40,'Relaciones que gestiona la aplicación',26,ink,True)
label(34,68,925,37,'Las líneas discontinuas indican dónde busca la aplicación un dato. PostgreSQL no impone estas asociaciones mediante claves foráneas.',14,gray)
for j,(a,b) in enumerate([
 ('student_item_views.item_id + item_type','materials.id o tasks.id según el tipo de recurso'),
 ('classroom_reports.item_id','Recurso reportado en el aula'),
 ('audit_logs.entity + entity_id','Registro al que se refiere la operación'),
 ('colegio_scholarships.studentId en el navegador','profiles.id del estudiante'),
 ('colegio_inventory_loans.assetId en el navegador','colegio_inventory_assets.id del bien prestado'),
 ('colegio_inventory_mains.assetId en el navegador','colegio_inventory_assets.id del bien en mantenimiento')]):
 y=116+j*54;u=box(34,y,422,42,a,teal,pale,12);v=box(544,y,422,42,b,teal,white,12)
 edge(u,v,[(456,y+21),(544,y+21)],teal,True)
for j,(t,s) in enumerate([
 ('Datos del dispositivo','El inventario identifica al docente por nombre. Becas, bienes, préstamos y mantenimiento dependen del navegador. También hay datos locales de progreso, medallas y copias de movimientos.'),
 ('Archivos','Las rutas de inscripción y entrega remiten a los depósitos privados enrollments y task-submissions. Los recursos de contenido usan también materiales e imagenes-contenido. Una ruta guardada como texto no garantiza que exista el archivo.'),
 ('Integraciones por confirmar','El código menciona cafeteria_inventory, cafeteria_orders y challenge_submissions. Estas tablas no aparecieron en el esquema público consultado. Los flujos correspondientes describen la lógica del código y requieren comprobar la integración.'),
 ('Servicios de noticias','La portada y la API de Vercel consultan school_news. El servidor Express consulta news. Su esquema alternativo también define admissions. La existencia de un servicio en el repositorio no acredita su despliegue.')]):
 x=34+j%2*480;y=458+j//2*143
 label(x,y,450,23,t,15,wine,True);label(x,y+25,444,99,s,13,ink)
X.ElementTree(mx).write(out/'Modelo-general.drawio',encoding='utf-8',xml_declaration=True)
toc.append([1,'Relaciones de la aplicación',1])
names=list(tables)
for i in range(8):
 page('Campos',1000,770,False)
 label(30,15,920,34,'Diccionario de datos     /     '+str(i+1)+' de 8',23,ink,True)
 label(30,52,945,22,'PK identifica la fila. Varios campos PK forman una sola clave. FK indica la tabla destino y siempre apunta a id. El signo ? permite NULL.',12,gray)
 toc.append([1,'Campos '+str(i*4+1)+' a '+str(i*4+4),p.number+1])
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
page('Notas',1000,770,False);toc.append([1,'Alcance y restricciones repetidas',p.number+1])
label(36,24,920,42,'Cómo interpretar el modelo',26,ink,True)
for j,(t,s) in enumerate([
 ('Alcance del levantamiento',f'El catálogo del 8 de diciembre de 2026 incluye 30 tablas públicas y aula_private.login_limits. De auth.users se muestran solo id y email para situar la identidad. Se representan {len(links)} referencias distintas entre campos y tablas. Se omiten los esquemas internos del proveedor, los valores de las filas, las políticas de acceso y los valores predeterminados.'),
 ('Cardinalidad y claves compuestas','Cada referencia obligatoria elige un origen y cada referencia opcional admite también NULL. Un origen puede tener muchas filas dependientes. En profiles, id es también la clave primaria, por lo que cada cuenta admite como máximo un perfil. En las claves únicas con campos opcionales, PostgreSQL puede admitir varias filas con NULL.'),
 ('Reportes de aula','classroom_reports.student_id referencia tanto profiles como auth.users. Para class_id se observaron dos restricciones hacia classes con acciones de borrado diferentes, SET NULL y CASCADE. Conviene revisar la intención y probar el borrado en un entorno aislado antes de modificar esas reglas.'),
 ('Actividades y entregas','tasks.lesson_id repite la referencia a lessons. En task_submissions y quiz_attempts se repite la unicidad del par actividad y estudiante. El gráfico agrupa las restricciones equivalentes. Una calificación en grades y la puntuación de una entrega se almacenan por separado.'),
 ('Lectura junto a los flujos','Las flechas del modelo físico salen de la tabla referenciada. En el mapa lógico de la primera página, las flechas discontinuas siguen la búsqueda desde el campo hasta su destino. La tabla auth.users se dibuja dos veces en el plano general para que se pueda seguir cada vínculo con claridad.'),
 ('Fuentes y límites de verificación','El catálogo se contrastó con el código de la revisión 53095bb. Los diagramas describen rutas, operaciones y decisiones principales. Los componentes complementarios pueden carecer de una ruta activa. La presencia de un flujo no acredita una prueba de extremo a extremo ni concede permisos al usuario.')]):
 y=84+j*110;label(36,y,920,23,t,16,wine,True);label(36,y+22,915,76,s,14,ink)
doc.set_toc(toc);doc.save(out/'Diccionario-de-datos.pdf',garbage=4,deflate=True)
assert not errors,errors
fl=pdf.open(out/'Flujos-por-modulo.pdf')
assert len(fl)==53 and sorted(v['page'] for v in fl[0].get_links())==list(range(1,53))
for i in range(1,len(fl)):
 assert [v['page'] for v in fl[i].get_links()]==[0]
 one=pdf.open();one.insert_pdf(fl,from_page=i,to_page=i,links=False)
 one.save(tmp/(f'{i:02}-'+slug(flows[i-1][1])+'.pdf'),garbage=4,deflate=True)
for name,count in [('Modelo-general',2),('Flujos-por-modulo',52)]:
 pages=X.parse(out/(name+'.drawio')).getroot()
 assert len(pages)==count and len({v.get('id') for v in pages})==count
 for d in pages:
  ids={v.get('id') for v in d.iter('mxCell') if v.get('vertex')}
  for e in d.iter('mxCell'):
   if e.get('edge'):assert {e.get('source'),e.get('target')}<=ids
with zipfile.ZipFile(out/'Diagramas.zip','w',zipfile.ZIP_DEFLATED) as z:
 for path in sorted(tmp.iterdir()):z.write(path,'flujos/'+path.suffix[1:]+'/'+path.name)
 for path in sorted(out.iterdir()):
  if path.is_file() and path.suffix in ['.pdf','.drawio','.png','.svg','.mmd','.md']:z.write(path,path.name)
 for path in root.iterdir():
  if path.suffix in ['.txt','.py']:z.write(path,'fuentes/'+path.name)
with zipfile.ZipFile(out/'Diagramas.zip') as z:
 assert z.testzip() is None
 assert sum(n.startswith('flujos/') for n in z.namelist())==156
print(len(tables),'entidades,',len(links),'referencias distintas. Enlaces, archivos editables y ZIP verificados.')
