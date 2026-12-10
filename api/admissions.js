const school = require('../server/school.cjs');

module.exports = async function admissions(req,res,services=school) {
  if (!school.method(req,res,'POST')) return;
  const data = school.fields(req.body,['parentName','email','phone','studentName','grade']);
  if (!data) return res.status(400).json({error:'Comprueba los datos obligatorios, el teléfono y el correo.'});
  const row = {parent_name:data.parentName,email:data.email,phone:data.phone,
    student_name:data.studentName,grade:data.grade,message:data.message || null};
  try {
    await services.insert(row);
  } catch (error) {
    console.error('Registro de admisión',error.code || 'INSERT_FAILED');
    return res.status(502).json({error:'No se pudo confirmar el registro de la solicitud.'});
  }
  // La solicitud ya se guardó. Un fallo del aviso no debe provocar una segunda alta.
  const params = {...data,message:data.message || 'Sin mensaje'};
  res.setHeader('Cache-Control','no-store');
  if (req.headers?.['x-school-delivery']==='browser') {
    return res.status(201).json({success:true,delivery:school.delivery(params)});
  }
  let notified = false;
  try {
    await services.mail(params);
    notified = true;
  } catch (error) {
    console.error('Aviso de admisión',error.code || 'MAIL_FAILED');
  }
  return res.status(201).json({success:true,notified});
};
