const school = require('../server/school.cjs');

module.exports = async function contact(req,res,services=school) {
  if (!school.method(req,res,'POST')) return;
  const data = school.fields(req.body,['name','email','subject','message']);
  if (!data) return res.status(400).json({error:'Comprueba el nombre, correo, asunto y mensaje.'});
  try {
    await services.mail({subject:'Contacto escolar · '+data.subject,
      text:[data.name,data.email,'',data.message].join('\n')});
    return res.status(200).json({success:true});
  } catch (error) {
    console.error('Contacto',error.code || 'MAIL_FAILED');
    return res.status(error.code==='MAIL_CONFIG'?503:502).json({error:'El correo institucional no está disponible. El mensaje no se pudo confirmar.'});
  }
};
