import { GoogleGenAI, Type } from "@google/genai";
import { PronunciationResult, Lesson, VocabCard } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

const textModel = "gemini-2.5-flash";
const ttsModel = "gemini-2.5-flash-preview-tts";

export const GeminiService = {
  /**
   * Converts Text to Speech using Gemini TTS model.
   * Returns base64 audio string (Raw PCM).
   */
  textToSpeech: async (text: string): Promise<string> => {
    if (!apiKey) throw new Error("API Key is missing");

    try {
      const response = await ai.models.generateContent({
        model: ttsModel,
        contents: { parts: [{ text }] },
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Aoede" }
            },
          },
        },
      });

      const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!audioData) throw new Error("No audio data generated");
      return audioData;
    } catch (error) {
      console.error("TTS Error:", error);
      throw error;
    }
  },

  /**
   * Transcribes Audio to Text (STT).
   */
  speechToText: async (base64Audio: string): Promise<string> => {
    if (!apiKey) throw new Error("API Key is missing");

    try {
      const response = await ai.models.generateContent({
        model: textModel,
        contents: {
          parts: [
            { inlineData: { mimeType: "audio/webm;codecs=opus", data: base64Audio } },
            { text: "Transcribe the spoken audio exactly. Return ONLY the text, no other words." }
          ]
        },
      });

      return response.text?.trim() || "";
    } catch (error) {
      console.error("STT Error:", error);
      throw error;
    }
  },

  /**
   * Analyzes speech audio for pronunciation against a target text.
   */
  analyzeSpeech: async (base64Audio: string, targetText: string): Promise<PronunciationResult> => {
    if (!apiKey) throw new Error("API Key is missing");

    const prompt = `
      You are a strict pronunciation coach. Analyze this audio recording against the target sentence: "${targetText}".
      Return a JSON object with:
      - score (0-100 integer)
      - correct (array of words pronounced correctly)
      - errors (array of specific pronunciation errors)
      - tips (array of actionable tips)
      - feedback (short encouraging summary)
    `;

    try {
      const response = await ai.models.generateContent({
        model: textModel,
        contents: {
          parts: [
            { inlineData: { mimeType: "audio/webm;codecs=opus", data: base64Audio } },
            { text: prompt }
          ]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.INTEGER },
              correct: { type: Type.ARRAY, items: { type: Type.STRING } },
              errors: { type: Type.ARRAY, items: { type: Type.STRING } },
              tips: { type: Type.ARRAY, items: { type: Type.STRING } },
              feedback: { type: Type.STRING },
            }
          }
        }
      });

      const text = response.text;
      if (!text) throw new Error("No response from AI");
      return JSON.parse(text) as PronunciationResult;
    } catch (error) {
      console.error("Speech Analysis Error:", error);
      throw error;
    }
  },

  /**
   * Generates a new lesson based on topic or level.
   */
  generateLesson: async (topic: string = "Daily Routines"): Promise<Lesson> => {
    if (!apiKey) throw new Error("API Key is missing");

    const prompt = `Create a beginner English lesson about "${topic}". Return JSON.`;

    try {
      const response = await ai.models.generateContent({
        model: textModel,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              content: { type: Type.STRING },
              vocabulary: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING },
                    definition: { type: Type.STRING }
                  }
                }
              },
              examples: { type: Type.ARRAY, items: { type: Type.STRING } },
              exercises: { type: Type.ARRAY, items: { type: Type.STRING } }
            }
          }
        }
      });
      
      const text = response.text;
      if (!text) throw new Error("No response");
      return JSON.parse(text) as Lesson;
    } catch (error) {
      console.error("Lesson Gen Error:", error);
      throw error;
    }
  },

  /**
   * Chat response generation.
   */
  chatWithTeacher: async (history: { role: string, content: string }[], message: string): Promise<string> => {
    if (!apiKey) throw new Error("API Key is missing");

    const chat = ai.chats.create({
      model: textModel,
      config: {
        systemInstruction: "You are a helpful and encouraging English language teacher. Keep answers concise (max 2-3 sentences) and easy to understand for beginners.",
      },
      history: history.map(h => ({ role: h.role, parts: [{ text: h.content }] }))
    });

    try {
      const result = await chat.sendMessage({ message });
      return result.text || "I couldn't understand that.";
    } catch (error) {
      console.error("Chat Error:", error);
      return "Sorry, connection error.";
    }
  },

  /**
   * Get a random vocabulary card.
   */
  getRamdomWord: async (): Promise<VocabCard> => {
    if (!apiKey) throw new Error("API Key is missing");

    const prompt = "Give me one random useful English word for a beginner (A2 level). Return JSON.";

    try {
      const response = await ai.models.generateContent({
        model: textModel,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              word: { type: Type.STRING },
              definition: { type: Type.STRING },
              example: { type: Type.STRING }
            }
          }
        }
      });
      
      const text = response.text;
      if (!text) throw new Error("No response");
      return JSON.parse(text) as VocabCard;
    } catch (error) {
      console.error("Vocab Error:", error);
      throw error;
    }
  }
};