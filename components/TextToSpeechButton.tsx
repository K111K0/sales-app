import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { Volume2, Loader } from 'lucide-react';

interface TextToSpeechButtonProps {
  text: string;
  className?: string;
}

// Helpers for audio decoding
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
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

const TextToSpeechButton: React.FC<TextToSpeechButtonProps> = ({ text, className }) => {
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, []);

  const handleSpeak = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent triggering card clicks
    if (loading || playing) return;

    // Use a clean prompt for Arabic text
    const cleanText = text.replace(/[^\u0600-\u06FF\s0-9a-zA-Z]/g, ' ');

    try {
      setLoading(true);

      const apiKey = String(import.meta.env.VITE_GEMINI_API_KEY || '').trim();
      if (!apiKey) {
        console.error("API Key missing");
        setLoading(false);
        return;
      }

      // Close previous context if exists to prevent browser limit errors
      if (audioContextRef.current) {
        await audioContextRef.current.close();
        audioContextRef.current = null;
      }

      const ai = new GoogleGenAI({ apiKey });

      const response = await (ai as any).models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Say in Arabic clearly: ${cleanText}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' }, // Voices: Puck, Charon, Kore, Fenrir, Zephyr
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (base64Audio) {
        const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        audioContextRef.current = outputAudioContext;

        const audioBuffer = await decodeAudioData(
          decode(base64Audio),
          outputAudioContext,
          24000,
          1,
        );

        const source = outputAudioContext.createBufferSource();
        const outputNode = outputAudioContext.createGain();

        source.buffer = audioBuffer;
        source.connect(outputNode);
        outputNode.connect(outputAudioContext.destination);

        source.onended = () => {
          setPlaying(false);
        };

        setLoading(false);
        setPlaying(true);
        source.start();
      } else {
        setLoading(false);
        console.error("No audio data returned");
      }

    } catch (error) {
      console.error("TTS Error:", error);
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleSpeak}
      disabled={loading || playing}
      className={`relative group overflow-hidden rounded-full p-2 transition-all duration-300 active:scale-95 ${className}
        ${playing ? 'bg-green-100 text-green-600 ring-2 ring-green-400 ring-offset-1' :
          loading ? 'bg-slate-100' : 'bg-white/80 backdrop-blur-md hover:bg-brand-primary hover:text-white shadow-sm border border-slate-100'}
      `}
      title="قراءة النص (AI)"
    >
      {loading ? (
        <Loader className="w-4 h-4 animate-spin text-brand-primary" />
      ) : (
        <Volume2 className={`w-4 h-4 ${playing ? 'animate-pulse' : ''}`} />
      )}

      {/* Shine effect */}
      {!loading && !playing && (
        <div className="absolute inset-0 -translate-x-full group-hover:animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none" />
      )}
    </button>
  );
};

export default TextToSpeechButton;
