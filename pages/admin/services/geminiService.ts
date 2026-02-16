import { GoogleGenAI } from '@google/genai';
import {
  chatWithGemini,
  getGeminiDisabledReason,
  getLiveClient as getSharedLiveClient,
  isGeminiConfigured,
} from '../../../services/gemini';

const GEMINI_TEXT_MODEL = 'gemini-2.5-flash';

let adminGeminiClient: GoogleGenAI | null = null;

const getDisabledError = (): Error =>
  new Error(getGeminiDisabledReason() || 'Gemini is unavailable.');

const getClient = (): GoogleGenAI => {
  if (adminGeminiClient) {
    return adminGeminiClient;
  }

  const apiKey = String(import.meta.env.VITE_GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw getDisabledError();
  }

  adminGeminiClient = new GoogleGenAI({ apiKey });
  return adminGeminiClient;
};

const normalize = (value: unknown): string => String(value || '').trim();

const extractText = (response: any): string => {
  const directText = response?.text;
  if (typeof directText === 'string' && directText.trim()) {
    return directText.trim();
  }

  if (typeof directText === 'function') {
    const fnText = directText.call(response);
    if (typeof fnText === 'string' && fnText.trim()) {
      return fnText.trim();
    }
  }

  const parts = response?.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts)) {
    return parts
      .map((part: { text?: string }) => String(part?.text || ''))
      .join('\n')
      .trim();
  }

  return '';
};

export const generateFastResponse = async (prompt: string): Promise<string> => {
  const cleanPrompt = normalize(prompt);
  if (!cleanPrompt) {
    return 'Please write a message first.';
  }

  if (!isGeminiConfigured()) {
    throw getDisabledError();
  }

  return chatWithGemini([{ role: 'user', text: cleanPrompt }]);
};

export const transcribeAudio = async (
  audioBase64: string,
  mimeType: string = 'audio/wav'
): Promise<string> => {
  const cleanAudio = normalize(audioBase64);
  if (!cleanAudio) {
    return 'No audio content provided.';
  }

  if (!isGeminiConfigured()) {
    throw getDisabledError();
  }

  const response = await (getClient() as any).models.generateContent({
    model: GEMINI_TEXT_MODEL,
    contents: [
      {
        role: 'user',
        parts: [
          { text: 'Transcribe this audio accurately. Return only the transcript text.' },
          {
            inlineData: {
              data: cleanAudio,
              mimeType: normalize(mimeType) || 'audio/wav',
            },
          },
        ],
      },
    ],
    config: {
      temperature: 0.1,
      maxOutputTokens: 1200,
    },
  });

  return extractText(response) || 'Could not transcribe the audio.';
};

export const analyzeImage = async (imageBase64: string, prompt: string): Promise<string> => {
  const cleanImage = normalize(imageBase64);
  const cleanPrompt = normalize(prompt) || 'Describe this image in detail.';

  if (!cleanImage) {
    return 'No image content provided.';
  }

  if (!isGeminiConfigured()) {
    throw getDisabledError();
  }

  const response = await (getClient() as any).models.generateContent({
    model: GEMINI_TEXT_MODEL,
    contents: [
      {
        role: 'user',
        parts: [
          { text: cleanPrompt },
          {
            inlineData: {
              data: cleanImage,
              mimeType: 'image/jpeg',
            },
          },
        ],
      },
    ],
    config: {
      temperature: 0.4,
      maxOutputTokens: 1000,
    },
  });

  return extractText(response) || 'Could not analyze the image.';
};

export const generateWithSearch = async (
  prompt: string
): Promise<{ text: string; groundingChunks: any[] }> => {
  const text = await generateFastResponse(prompt);
  return { text, groundingChunks: [] };
};

export const generateSmartContent = async (
  prompt: string,
  complex: boolean = false
): Promise<string> => {
  const cleanPrompt = normalize(prompt);
  if (!cleanPrompt) {
    return 'Please provide a prompt.';
  }

  const enrichedPrompt = complex
    ? `${cleanPrompt}\n\nGive a structured answer with summary, key insights, and next actions.`
    : cleanPrompt;

  return generateFastResponse(enrichedPrompt);
};

export const getLiveClient = (): any => {
  if (!isGeminiConfigured()) {
    throw getDisabledError();
  }
  return getSharedLiveClient();
};
