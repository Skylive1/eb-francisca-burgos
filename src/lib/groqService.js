import { geminiService } from "./geminiService";

/**
 * Puente de compatibilidad: redirige las llamadas de groqService al nuevo geminiService
 * potenciado por la API de Google Gemini (Interactions API).
 */
export const groqService = {
  generateSummary: (...args) => geminiService.generateSummary(...args),
  getChatResponse: (...args) => geminiService.getChatResponse(...args),
  getTutorResponse: (...args) => geminiService.getTutorResponse(...args),
  generateTeacherChallenge: (...args) => geminiService.generateTeacherChallenge(...args),
  getCreativeFeedback: (...args) => geminiService.getCreativeFeedback(...args),
};
