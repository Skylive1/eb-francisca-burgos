const school = require('../server/school.cjs');

module.exports = async function contact(req,res,services=school) {
  if (!school.method(req,res,'POST')) return;
  const data = school.fields(req.body,['name','email','subject','message']);
  if (!data) return res.status(400).json({error:'Comprueba el nombre, correo, asunto y mensaje.'});
  const params = {parentName:data.name,email:data.email,phone:'N/A',studentName:'N/A',
    grade:data.subject,message:data.message};
  res.setHeader('Cache-Control','no-store');
  if (req.headers?.['x-school-delivery']==='browser') {
    return res.status(200).json({delivery:school.delivery(params)});
  }
  try {
    await services.mail(params);
    return res.status(200).json({success:true});
  } catch (error) {
    console.error('Contacto',error.code || 'MAIL_FAILED');
    return res.status(502).json({error:'El correo institucional no está disponible. El mensaje no se pudo confirmar.'});
  }
};
