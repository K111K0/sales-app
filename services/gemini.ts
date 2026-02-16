import { GoogleGenAI, Modality } from "@google/genai";

const GEMINI_DISABLED_ERROR =
'Gemini is not configured. Set VITE_GEMINI_API_KEY in .env.local and restart the dev server.';

let geminiClient: GoogleGenAI | null = null;

const readGeminiApiKey = (): string =>
  String(import.meta.env.VITE_GEMINI_API_KEY || '').trim();

export const isGeminiConfigured = (): boolean => readGeminiApiKey().length > 0;

export const getGeminiDisabledReason = (): string | null =>
  isGeminiConfigured() ? null : GEMINI_DISABLED_ERROR;

const getClient = (): GoogleGenAI => {
  if (geminiClient) {
    return geminiClient;
  }

  const apiKey = readGeminiApiKey();
  if (!apiKey) {
    throw new Error(GEMINI_DISABLED_ERROR);
  }

  geminiClient = new GoogleGenAI({ apiKey });
  return geminiClient;
};

const getDisabledError = () => new Error(getGeminiDisabledReason() || 'Gemini is unavailable.');

// --- Audio Helpers ---
export function decodeBase64ToUint8Array(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// --- 1. Chat with Gemini (replaces nearby / Find Lunch) ---
export type ChatMessage = { role: 'user' | 'model'; text: string };

export type ChatOptions = { systemInstruction?: string };

const RATE_LIMIT_MSG = 'RATE_LIMIT';
const GEMINI_TEXT_MODEL = 'gemini-2.5-flash';

function isRateLimitError(err: unknown): boolean {
  const e = err as { status?: number; statusCode?: number; message?: string; error?: { code?: number } };
  if (e?.status === 429 || e?.statusCode === 429 || e?.error?.code === 429) return true;
  const msg = String(e?.message ?? '');
  return /429|quota|RESOURCE_EXHAUSTED|Too Many Requests/i.test(msg);
}

const normalizeText = (value: unknown): string => String(value || '').trim();

const extractTextFromResponse = (response: any): string => {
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
    const combined = parts
      .map((part: { text?: string }) => String(part?.text || ''))
      .join('\n')
      .trim();
    if (combined) {
      return combined;
    }
  }

  return '';
};

export const chatWithGemini = async (messages: ChatMessage[], options?: ChatOptions): Promise<string> => {
  if (!isGeminiConfigured()) {
    throw getDisabledError();
  }

  const cleanedMessages = messages
    .map((msg) => ({
      role: msg.role,
      text: normalizeText(msg.text),
    }))
    .filter((msg) => msg.text.length > 0);

  if (cleanedMessages.length === 0) {
    return 'Please send a message first.';
  }

  try {
    const client = getClient();
    const response = await (client as any).models.generateContent({
      model: GEMINI_TEXT_MODEL,
      contents: cleanedMessages.map((msg) => ({
        role: msg.role,
        parts: [{ text: msg.text }],
      })),
      config: {
        systemInstruction: options?.systemInstruction || undefined,
        temperature: 0.5,
        topP: 0.9,
        maxOutputTokens: 700,
      },
    });

    const text = extractTextFromResponse(response);
    return text || 'I could not generate a response for that request.';
  } catch (err) {
    if (isRateLimitError(err)) {
      const rateLimitError = new Error(RATE_LIMIT_MSG) as Error & { code?: string };
      rateLimitError.code = 'RATE_LIMIT';
      throw rateLimitError;
    }

    throw err;
  }
};

export { RATE_LIMIT_MSG };

// --- 2. Search Grounding ---
export const researchCustomer = async (customerName: string) => {
  const safeName = normalizeText(customerName);
  if (!safeName) {
    return 'Please provide a customer name.';
  }

  const prompt = [
    `Create a short customer preparation brief for "${safeName}".`,
    'Include:',
    '- 3 discovery questions',
    '- 2 likely objections and how to respond',
    '- 1 practical follow-up action',
    'Keep it concise and action-oriented for a field sales rep.'
  ].join('\n');

  return chatWithGemini([{ role: 'user', text: prompt }]);
};

// --- 3. Fast AI Responses ---
export const draftFollowUpEmail = async (customerName: string, outcome: string, notes: string) => {
  const safeCustomerName = normalizeText(customerName) || 'Customer';
  const safeOutcome = normalizeText(outcome) || 'Follow-up required';
  const safeNotes = normalizeText(notes) || 'No additional notes';

  const prompt = [
    'Write a professional follow-up email for a sales rep.',
    `Customer name: ${safeCustomerName}`,
    `Visit outcome: ${safeOutcome}`,
    `Notes: ${safeNotes}`,
    'Constraints:',
    '- Keep it under 150 words',
    '- Tone: polite, confident, action-oriented',
    '- Include a clear next step and closing line',
    '- Return only the email body text',
  ].join('\n');

  return chatWithGemini([{ role: 'user', text: prompt }]);
};

// --- 4. Generate Speech (TTS) via Text-to-Speech Model ---
export const generateSpeech = async (text: string, language = 'ar'): Promise<Uint8Array> => {
  if (!isGeminiConfigured()) {
    throw getDisabledError();
  }

  try {
    const client = getClient();
    const cleanText = text.replace(/[^\u0600-\u06FF\s0-9a-zA-Z]/g, ' ');

    const response = await (client as any).models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Say in Arabic clearly: ${cleanText}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Charon' }, // Voices: Puck, Charon, Kore, Fenrir, Zephyr
          },
        },
      },
    });

    const base64Audio = response?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error('No audio data in response');
    }

    return decodeBase64ToUint8Array(base64Audio);
  } catch (error) {
    console.error('[Gemini TTS Error]', error);
    throw error;
  }
};

// --- 5. Generate Speech (Daily Briefing) ---
export const generateDailyBriefingAudio = async (text: string) => {
  if (!isGeminiConfigured()) {
    throw getDisabledError();
  }

  const cleanText = normalizeText(text).replace(/[^\u0600-\u06FF\s0-9a-zA-Z]/g, ' ');
  if (!cleanText) {
    throw new Error('Daily briefing text is empty.');
  }

  try {
    const client = getClient();
    const response = await (client as any).models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Say in Arabic clearly: ${cleanText}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error('No audio data in response');
    }

    return base64Audio as string;
  } catch (err) {
    if (isRateLimitError(err)) {
      const rateLimitError = new Error(RATE_LIMIT_MSG) as Error & { code?: string };
      rateLimitError.code = 'RATE_LIMIT';
      throw rateLimitError;
    }

    throw err;
  }
};

// --- 6. Live API (Conversational) ---
export const getLiveClient = (): any => {
    return getClient().live;
};
