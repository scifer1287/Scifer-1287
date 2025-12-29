import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { Message, PersonaMode } from "../types.ts";
import { SADHU_SYSTEM_INSTRUCTION, FAKIR_SYSTEM_INSTRUCTION } from "../constants.ts";

const getSystemInstruction = (mode: PersonaMode): string => {
  return mode === 'sadhu' ? SADHU_SYSTEM_INSTRUCTION : FAKIR_SYSTEM_INSTRUCTION;
};

export const generateResponse = async (
  currentHistory: Message[],
  userMessage: string,
  mode: PersonaMode
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Convert app history to Gemini format (simplification for this context)
    // We strictly use the system instruction to set the persona
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [
        ...currentHistory.map(m => ({
          role: m.role,
          parts: [{ text: m.text }]
        })),
        { role: 'user', parts: [{ text: userMessage }] }
      ],
      config: {
        systemInstruction: getSystemInstruction(mode),
        temperature: 0.8, // Slightly creative for spiritual personas
      }
    });

    return response.text || "The spirits are silent right now, child. Try again.";
  } catch (error) {
    console.error("Error generating text:", error);
    throw new Error("The connection to the ethereal plane is weak.");
  }
};

export const generateVision = async (
  prompt: string,
  mode: PersonaMode
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const artisticStyle = mode === 'sadhu' 
      ? "ancient indian art style, spiritual, mandala, watercolor, mystical, himalayan atmosphere, saffron tones"
      : "sufi miniature painting style, geometric patterns, mystical, dreamlike, persian art influence, emerald and gold tones";

    const enhancedPrompt = `A spiritual vision of: ${prompt}. ${artisticStyle}, high quality, ethereal lighting.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: enhancedPrompt }]
      },
      config: {
        // No system instruction for image models typically, usually handled in prompt
      }
    });

    // Extract image
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    
    throw new Error("No vision received.");
  } catch (error) {
    console.error("Error generating vision:", error);
    throw new Error("The inner eye is clouded.");
  }
};