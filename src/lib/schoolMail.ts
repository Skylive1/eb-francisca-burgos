import emailjs from '@emailjs/browser';

type Delivery = {
  serviceId: string;
  templateId: string;
  publicKey: string;
  params: Record<string,string>;
};

export async function sendSchoolMail({serviceId,templateId,publicKey,params}: Delivery) {
  const result = await emailjs.send(serviceId,templateId,params,{publicKey});
  if (result.status !== 200 || result.text.trim() !== 'OK') {
    throw new Error('El servicio de correo no confirmó el envío.');
  }
}
