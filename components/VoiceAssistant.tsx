import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Modality, FunctionDeclaration, Type } from '@google/genai';
import { getGeminiDisabledReason, getLiveClient, isGeminiConfigured } from '../services/gemini';
import { createBlob, base64ToUint8Array, decodeAudioData } from '../utils/audio';
import { useStore } from '../store';

const UI_MAP = `
UI selectors available for contextual guidance:
- Navigation: nav
- Dashboard: a[href='#/dashboard']
- Customers: a[href='#/customers']
- Chat: a[href='#/chat']
- Settings: a[href='#/settings']
- Quick actions: .quick-actions-grid
- Stats cards: .stat-card-container
`;

const APP_MANUAL = `
You are SalesPro Assistant, an in-app voice guide.
${UI_MAP}

Rules:
1. Use navigate_to_page when asked to open a page.
2. Use highlight_ui_element to help the user find UI controls.
3. Keep responses concise and action-oriented.
`;

const tools: FunctionDeclaration[] = [
  {
    name: 'navigate_to_page',
    description: 'Navigate to a page path in the app.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        path: { type: Type.STRING, description: 'e.g. /dashboard, /customers, /visits' }
      },
      required: ['path']
    }
  },
  {
    name: 'highlight_ui_element',
    description: 'Highlight a relevant UI element by selector.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        selector: { type: Type.STRING, description: 'CSS selector from the available map' },
        description: { type: Type.STRING, description: 'Optional short label' }
      },
      required: ['selector']
    }
  },
  {
    name: 'get_dashboard_stats',
    description: 'Return quick dashboard stats for visits and calls.',
    parameters: { type: Type.OBJECT, properties: {} }
  }
];

const VoiceAssistant: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, visits, calls } = useStore();

  const [status, setStatus] = useState<'idle' | 'connecting' | 'listening' | 'speaking'>('idle');
  const [connectionError, setConnectionError] = useState<string>(getGeminiDisabledReason() || '');
  const voiceReady = isGeminiConfigured();

  const audioContextRef = useRef<AudioContext | null>(null);
  const outputContextRef = useRef<AudioContext | null>(null);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sessionRef = useRef<any>(null);
  const nextStartTimeRef = useRef<number>(0);
  const scheduledSourcesRef = useRef<AudioBufferSourceNode[]>([]);

  const locateElement = useCallback((selector: string) => {
    let target = document.querySelector(selector);

    if (!target && !selector.includes('[')) {
      const fallbackNodes = Array.from(document.querySelectorAll('button, a, h1, h2, h3'));
      target = fallbackNodes.find((node) => node.textContent?.toLowerCase().includes(selector.toLowerCase())) || null;
    }

    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, []);

  const handleToolCall = useCallback(
    async (functionCalls: any[]) => {
      const responses = [];

      for (const call of functionCalls) {
        let result = {};

        try {
          switch (call.name) {
            case 'navigate_to_page':
              navigate(call.args.path);
              result = { success: true };
              break;
            case 'highlight_ui_element':
              locateElement(call.args.selector);
              result = { success: true, description: call.args.description || null };
              break;
            case 'get_dashboard_stats':
              result = { visits: visits.length, calls: calls.length, user: user.name };
              break;
            default:
              result = { error: 'Unknown tool call' };
              break;
          }
        } catch (error: any) {
          result = { error: error?.message || 'Tool call failed' };
        }

        responses.push({ id: call.id, name: call.name, response: { result } });
      }

      if (sessionRef.current) {
        sessionRef.current.sendToolResponse({ functionResponses: responses });
      }
    },
    [calls.length, locateElement, navigate, user.name, visits.length]
  );

  const stopSession = useCallback(() => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }

    if (inputSourceRef.current) inputSourceRef.current.disconnect();
    if (processorRef.current) processorRef.current.disconnect();
    if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop());

    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      void audioContextRef.current.close().catch(() => undefined);
    }

    if (outputContextRef.current && outputContextRef.current.state !== 'closed') {
      void outputContextRef.current.close().catch(() => undefined);
    }

    scheduledSourcesRef.current.forEach((source) => {
      try {
        source.stop();
      } catch {
        // Ignore stop race conditions.
      }
    });

    scheduledSourcesRef.current = [];
    nextStartTimeRef.current = 0;
    setStatus('idle');
  }, []);

  const startSession = useCallback(async () => {
    setConnectionError('');
    setStatus('connecting');

    try {
      let liveClient;
      try {
        liveClient = getLiveClient();
      } catch (error: any) {
        setConnectionError(error?.message || 'Voice assistant is unavailable right now.');
        setStatus('idle');
        return;
      }

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      audioContextRef.current = new AudioContextClass({ sampleRate: 16000 });
      outputContextRef.current = new AudioContextClass({ sampleRate: 24000 });

      streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      const dynamicContext = `Context: user=${user.name}, page=${location.pathname}`;

      const sessionPromise = liveClient.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } } },
          systemInstruction: APP_MANUAL + dynamicContext,
          tools: [{ functionDeclarations: tools }]
        },
        callbacks: {
          onopen: () => {
            setStatus('listening');
            if (!audioContextRef.current || !streamRef.current) return;

            const source = audioContextRef.current.createMediaStreamSource(streamRef.current);
            const processor = audioContextRef.current.createScriptProcessor(4096, 1, 1);

            processor.onaudioprocess = (event) => {
              const inputData = event.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData, 16000);

              sessionPromise
                .then((session: any) => {
                  if (session && typeof session.sendRealtimeInput === 'function') {
                    session.sendRealtimeInput({ media: pcmBlob });
                  }
                })
                .catch(() => undefined);
            };

            source.connect(processor);
            processor.connect(audioContextRef.current.destination);
            inputSourceRef.current = source;
            processorRef.current = processor;
          },
          onmessage: async (message: any) => {
            if (message.toolCall) {
              await handleToolCall(message.toolCall.functionCalls);
            }

            if (message.serverContent?.modelTurn?.parts?.[0]?.inlineData && outputContextRef.current) {
              setStatus('speaking');
              const audioData = message.serverContent.modelTurn.parts[0].inlineData.data;
              const buffer = await decodeAudioData(base64ToUint8Array(audioData), outputContextRef.current, 24000);
              const source = outputContextRef.current.createBufferSource();

              source.buffer = buffer;
              source.connect(outputContextRef.current.destination);

              const now = outputContextRef.current.currentTime;
              const startTime = Math.max(now, nextStartTimeRef.current);
              source.start(startTime);
              nextStartTimeRef.current = startTime + buffer.duration;
              scheduledSourcesRef.current.push(source);

              source.onended = () => {
                if (outputContextRef.current && outputContextRef.current.currentTime >= nextStartTimeRef.current - 0.1) {
                  setStatus('listening');
                }
              };
            }
          },
          onclose: stopSession,
          onerror: () => {
            setConnectionError('Voice assistant session ended unexpectedly.');
            stopSession();
          }
        }
      });

      sessionRef.current = await sessionPromise;
    } catch (error) {
      console.error(error);
      setConnectionError('Unable to start voice assistant. Check microphone permission and Gemini configuration.');
      stopSession();
    }
  }, [handleToolCall, location.pathname, stopSession, user.name]);

  useEffect(() => {
    return () => {
      stopSession();
    };
  }, [stopSession]);

  const isActive = status !== 'idle';
  const isListening = status === 'listening';
  const isSpeaking = status === 'speaking';
  const isConnecting = status === 'connecting';

  const handleMicToggle = useCallback(() => {
    if (isActive) {
      stopSession();
      return;
    }

    if (!voiceReady) {
      setConnectionError(getGeminiDisabledReason() || 'Voice assistant is not configured.');
      return;
    }

    void startSession();
  }, [isActive, startSession, stopSession, voiceReady]);

  const buttonTitle = !voiceReady
    ? connectionError || 'Voice assistant unavailable'
    : isConnecting
      ? 'Connecting voice assistant...'
      : isListening
        ? 'Listening. Tap to stop.'
        : isSpeaking
          ? 'Speaking. Tap to stop.'
          : 'Start voice assistant';

  return (
    <button
      type="button"
      onClick={handleMicToggle}
      disabled={!voiceReady && !isActive}
      className={`md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-16 h-16 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 ${
        !voiceReady && !isActive
          ? 'bg-gray-500/70 text-white cursor-not-allowed'
          : isActive
            ? 'bg-red-500 scale-110 shadow-red-500/40'
            : 'bg-gradient-to-br from-brand-500 to-brand-600 text-white hover:shadow-2xl hover:shadow-brand-500/50 hover:scale-110'
      }`}
      aria-label={buttonTitle}
      title={buttonTitle}
    >
      {(isListening || isSpeaking) && (
        <span
          className={`absolute inset-0 rounded-full ${
            isSpeaking ? 'bg-emerald-500/25' : 'bg-brand-500/25'
          } animate-ping`}
        />
      )}

      <span className="relative z-10 flex items-center justify-center">
        {isConnecting ? (
          <span className="w-6 h-6 rounded-full border-2 border-white/30 border-t-white animate-spin" />
        ) : isListening || isSpeaking ? (
          <span className="flex items-center gap-0.5">
            {[1, 2, 3].map((bar) => (
              <span
                key={bar}
                className={`w-1 rounded-full ${isSpeaking ? 'bg-emerald-200' : 'bg-white'} animate-[bounce_0.9s_infinite]`}
                style={{ height: `${10 + bar * 4}px`, animationDelay: `${bar * 0.1}s` }}
              />
            ))}
          </span>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" x2="12" y1="19" y2="22" />
          </svg>
        )}
      </span>
    </button>
  );
};

export default VoiceAssistant;
