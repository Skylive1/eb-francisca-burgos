const school = require('../server/school.cjs');

module.exports = async function news(req,res,services=school) {
  if (!school.method(req,res,'GET')) return;
  try {
    const rows = await services.news();
    if (!Array.isArray(rows)) throw Error('Respuesta inesperada');
    return res.status(200).json(rows);
  } catch (error) {
    console.error('Noticias',error.code || error.message);
    return res.status(502).json({error:'No se pudieron consultar las noticias.'});
  }
};
