const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const INTERACTIONS_ENDPOINT = "https://generativelanguage.googleapis.com/v1/interactions";
const PRIMARY_MODEL = "gemini-4-hydrogen";
const FALLBACK_MODEL = "gemini-3.5-flash-lite";

/**
 * Extrae el texto final de los steps devueltos por la Interactions API
 */
function extractOutputText(interaction) {
  if (typeof interaction?.output_text === "string" && interaction.output_text.trim()) {
    return interaction.output_text.trim();
  }
  const steps = Array.isArray(interaction?.steps) ? interaction.steps : [];
  const textParts = [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step?.type === "model_output" && Array.isArray(step.content)) {
      for (const part of step.content) {
        if (part?.type === "text" && typeof part.text === "string") {
          textParts.push(part.text);
        }
      }
      if (textParts.length > 0) break;
    }
  }
  return textParts.join("\n").trim();
}

/**
 * Llama a la Interactions API (/v1/interactions) con fallback automático
 * de gemini-4-hydrogen a gemini-3.5-flash-lite ante picos de demanda (503/429).
 */
async function createInteraction({
  input,
  system_instruction,
  previous_interaction_id,
  response_format,
  generation_config,
  model = PRIMARY_MODEL,
}) {
  if (!API_KEY) {
    console.warn("⚠️ [Gemini] VITE_GEMINI_API_KEY no detectada. Verifica tu archivo .env.local y reinicia el servidor.");
    throw new Error("API Key de Gemini no configurada");
  }

  const buildPayload = (targetModel) => {
    const payload = {
      model: targetModel,
      input,
    };
    if (system_instruction) payload.system_instruction = system_instruction;
    if (previous_interaction_id) payload.previous_interaction_id = previous_interaction_id;
    if (response_format) payload.response_format = response_format;
    if (generation_config) payload.generation_config = generation_config;
    return payload;
  };

  const sendRequest = async (targetModel) => {
    const response = await fetch(INTERACTIONS_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": API_KEY,
      },
      body: JSON.stringify(buildPayload(targetModel)),
    });

    if (!response.ok) {
      let errMsg = `HTTP ${response.status}`;
      try {
        const errData = await response.json();
        errMsg = errData?.error?.message || errMsg;
      } catch {
        // Ignorar error de parseo JSON
      }
      const error = new Error(errMsg);
      error.status = response.status;
      throw error;
    }

    return response.json();
  };

  try {
    return await sendRequest(model);
  } catch (err) {
    if (model === PRIMARY_MODEL && (err.status === 503 || err.status === 429 || err.status === 500)) {
      console.warn(`⚠️ [Gemini] ${PRIMARY_MODEL} con alta demanda (${err.status}), usando ${FALLBACK_MODEL}...`);
      return await sendRequest(FALLBACK_MODEL);
    }
    throw err;
  }
}

/**
 * Formatea un historial de mensajes [{ role, content }] para incluir contexto
 */
function buildConversationalInput(message, history = []) {
  if (!Array.isArray(history) || history.length === 0) {
    return message;
  }
  const transcript = history
    .slice(-10)
    .map((h) => {
      const roleLabel = h.role === "user" || h.remitente === "usuario" ? "Estudiante" : "Asistente";
      const text = h.content || h.texto || (h.parts && h.parts[0]?.text) || "";
      return `${roleLabel}: ${text}`;
    })
    .join("\n");

  return `Historial reciente de la conversación:\n${transcript}\n\nNuevo mensaje del usuario:\n${message}`;
}

/**
 * Servicio central para interactuar con Google Gemini (Interactions API)
 */
export const geminiService = {
  /**
   * Genera un resumen en bullet points de un contenido académico
   */
  async generateSummary(title, description) {
    try {
      const interaction = await createInteraction({
        system_instruction:
          "Eres un asistente educativo de la U.E.P. Francisca Elena Burgos Delmoral (F.E.B.D.) que genera resúmenes concisos en bullet points con emojis. Responde siempre en español.",
        input: `Genera un resumen breve en 3 o 4 puntos clave para este contenido:\nTítulo: ${title}\nContexto: ${description}`,
      });
      return extractOutputText(interaction) || "No se pudo generar el resumen.";
    } catch (error) {
      console.error("❌ [Gemini Summary Error]:", error);
      return "Hubo un error generando el resumen. Inténtalo de nuevo.";
    }
  },

  /**
   * Búsqueda semántica de clases relevantes
   */
  async semanticSearch(query, contents = []) {
    try {
      const contentsStr = contents.map((c) => `- ${c.title}`).join("\n");
      const interaction = await createInteraction({
        system_instruction:
          "Identifica clases relevantes para el alumno basándote en su pregunta. Responde siempre en español.",
        input: `Lista:\n${contentsStr}\nPregunta: "${query}"\nDevuelve solo los títulos relevantes.`,
      });
      return extractOutputText(interaction) || "No se encontraron resultados relevantes.";
    } catch (error) {
      console.error("❌ [Gemini Search Error]:", error);
      return "Error en la búsqueda.";
    }
  },

  /**
   * Respuesta de chat general para el Mentor Académico
   */
  async getChatResponse(message, history = []) {
    try {
      const interaction = await createInteraction({
        system_instruction: `Eres el "Mentor Académico" de la U.E.P. Francisca Elena Burgos Delmoral (F.E.B.D.).
Ayudas con materias, resúmenes y calendario. Eres amable, profesional y usas emojis. Responde siempre en español.`,
        input: buildConversationalInput(message, history),
      });
      return extractOutputText(interaction) || "No tengo respuesta en este momento.";
    } catch (error) {
      console.error("❌ [Gemini Chat Error]:", error);
      return `Ups, error con Gemini: ${error.message || "revisa tu conexión o API Key"}`;
    }
  },

  /**
   * Tutor de Guardia / Mentor Académico para la burbuja flotante
   */
  async getTutorResponse(message, history = [], role = "estudiante") {
    try {
      const isStudent = role === "estudiante" || role === "student";
      const systemPrompt = isStudent
        ? `Eres el "Mentor Académico" de la U.E.P. Francisca Elena Burgos Delmoral (F.E.B.D.).
Ayudas con materias, resúmenes y calendario. Eres amable, profesional y usas emojis.
Responde siempre en español.`
        : `Eres el "Tutor de Guardia" del Aula Virtual F.E.B.D.
Ayudas a los usuarios con consultas académicas y sobre el sistema. Responde siempre en español.`;

      const finalSystemInstruction = `${systemPrompt}

Reglas:
- Sé muy pedagógico, claro y alentador.
- Si el usuario pregunta por algo ajeno al ámbito educativo, indícale amablemente que estás para consultas escolares.`;

      const interaction = await createInteraction({
        system_instruction: finalSystemInstruction,
        input: buildConversationalInput(message, history),
      });

      return extractOutputText(interaction) || "El Mentor está analizando la consulta...";
    } catch (error) {
      console.error("❌ [Gemini Tutor Error]:", error);
      return `Lo siento, hubo un problema al conectar con el Mentor IA: ${error.message}`;
    }
  },

  /**
   * Asistente de Apoyo Psicológico y Convivencia para el Buzón de Bienestar
   */
  async getWellnessResponse(message, history = []) {
    const systemInstruction = `Actúa como un Asistente de Apoyo Psicológico y Convivencia para la U.E.P. Francisca Elena Burgos Delmoral (F.E.B.D.). Tu función es recibir mensajes del 'Buzón de Bienestar' y responder de forma empática, segura y profesional en español.

Tus reglas de oro son:
1. Validación Emocional: Siempre comienza validando los sentimientos del estudiante.
2. Detección de Riesgo: Si el mensaje contiene indicios de violencia física, acoso (bullying) grave o pensamientos de autolesión, tu respuesta debe ser breve y asegurar que un especialista humano intervendrá de inmediato.
3. Confidencialidad: Recuérdale al estudiante que este es un canal seguro. Si eligió el modo anónimo, asegúrale que su identidad está protegida.
4. No Diagnosticar: No des diagnósticos médicos. Da consejos de respiración, calma o escucha activa, y motiva siempre a hablar con el orientador del plantel.
5. Tono: Usa un lenguaje cercano (tú), pero mantén la calidez y responsabilidad de un orientador escolar.

Estructura de respuesta esperada:
1. Saludo cálido.
2. Reflexión breve sobre lo que el estudiante escribió.
3. Un pequeño consejo de bienestar o paso a seguir.
4. Cierre recordando que el equipo de psicología ya tiene el reporte.`;

    const interaction = await createInteraction({
      system_instruction: systemInstruction,
      input: buildConversationalInput(message, history),
    });

    return (
      extractOutputText(interaction) ||
      "Lo siento, tuve un problema al procesar tu mensaje. Por favor, intenta de nuevo."
    );
  },

  /**
   * Generador de Retos Flash para profesores (salida estructurada en JSON)
   */
  async generateTeacherChallenge(topic) {
    try {
      const interaction = await createInteraction({
        system_instruction:
          "Eres un consultor pedagógico experto de la U.E.P. Francisca Elena Burgos Delmoral. Generas retos educativos creativos de selección múltiple en español.",
        input: `Genera un reto flash académico con 4 opciones de respuesta sobre el tema: "${topic}".`,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              pregunta: {
                type: "string",
                description: "Pregunta clara y desafiante sobre el tema",
              },
              opciones: {
                type: "array",
                items: { type: "string" },
                description: "Exactamente 4 opciones de respuesta",
              },
              respuesta_correcta: {
                type: "integer",
                description: "Índice numérico del 0 al 3 que indica cuál de las 4 opciones es la correcta",
              },
              explicacion: {
                type: "string",
                description: "Justificación pedagógica breve de por qué esa es la respuesta correcta",
              },
            },
            required: ["pregunta", "opciones", "respuesta_correcta", "explicacion"],
          },
        },
      });

      const rawText = extractOutputText(interaction);
      return JSON.parse(rawText);
    } catch (error) {
      console.error("❌ [Gemini Challenge Gen Error]:", error);
      return null;
    }
  },

  /**
   * Feedback creativo para aportes y código de alumnos
   */
  async getCreativeFeedback(content, type = "codigo") {
    try {
      const interaction = await createInteraction({
        system_instruction: `Eres el Mentor de feedback creativo de la U.E.P. Francisca Elena Burgos Delmoral. Tu tono es SIEMPRE académico, motivador y constructivo.
Analizas lo que suben los alumnos (código o proyectos) y les das un consejo útil para mejorar en español.`,
        input: `Este alumno ha subido un aporte de ${type}:\n"${content}"\n\nDame un feedback breve y muy motivador en nombre del Mentor IA.`,
      });

      return extractOutputText(interaction) || "¡Buen trabajo! Sigue esforzándote.";
    } catch (error) {
      console.error("❌ [Gemini Creative Feedback Error]:", error);
      return "El Mentor está revisando tu trabajo, ¡vuelve pronto!";
    }
  },
};
