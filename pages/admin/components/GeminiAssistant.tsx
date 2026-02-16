import React, { useState, useRef, useEffect } from 'react';
import { Bot, Mic, Send, Image as ImageIcon, X, Loader2, Sparkles, MicOff, Search, Volume2 } from 'lucide-react';
import { generateFastResponse, generateWithSearch, analyzeImage, transcribeAudio, getLiveClient } from '../services/geminiService';
import { useChat, ChatMessage } from '../context/ChatContext';
import { LiveServerMessage, Modality } from '@google/genai';

const GeminiAssistant: React.FC = () => {
  const { messages, addMessage, isOpen, setIsOpen, setIsDashboardView } = useChat();
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLiveActive, setIsLiveActive] = useState(false);
  const [useSearch, setUseSearch] = useState(false);
  
  // Refs for media handling
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Live API Refs
  const liveSessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue,
      type: 'text',
      timestamp: new Date()
    };

    addMessage(userMsg);
    setInputValue('');
    setIsLoading(true);

    try {
      let responseText = '';

      if (useSearch) {
        const result = await generateWithSearch(userMsg.content);
        responseText = result.text || 'عذراً، لم أجد إجابة.';
      } else {
        responseText = await generateFastResponse(userMsg.content) || 'عذراً، حدث خطأ.';
      }

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: responseText,
        type: 'text',
        timestamp: new Date()
      };
      addMessage(aiMsg);
    } catch (error) {
      console.error(error);
      const errorMsg: ChatMessage = {
        id: Date.now().toString(),
        role: 'assistant',
        content: 'عذراً، واجهت مشكلة في معالجة طلبك.',
        type: 'text',
        timestamp: new Date()
      };
      addMessage(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      const base64Data = base64.split(',')[1];

      const userMsg: ChatMessage = {
        id: Date.now().toString(),
        role: 'user',
        content: 'تحليل هذه الصورة',
        type: 'image',
        attachment: base64,
        timestamp: new Date()
      };
      addMessage(userMsg);
      setIsLoading(true);

      try {
        const response = await analyzeImage(base64Data, "صف هذه الصورة بالتفصيل وعلاقتها بعمليات الضيافة إذا أمكن.");
        const aiMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: response || 'لم أتمكن من تحليل الصورة.',
          type: 'text',
          timestamp: new Date()
        };
        addMessage(aiMsg);
      } catch (error) {
        const errorMsg: ChatMessage = {
          id: Date.now().toString(),
          role: 'assistant',
          content: 'فشل تحليل الصورة.',
          type: 'text',
          timestamp: new Date()
        };
        addMessage(errorMsg);
      } finally {
        setIsLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // --- Live API Implementation ---

  const startLiveSession = async () => {
    try {
      setIsLiveActive(true);
      const liveClient = getLiveClient();
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      audioContextRef.current = new AudioContextClass({ sampleRate: 16000 });
      
      // Setup audio output
      const outputAudioContext = new AudioContextClass({ sampleRate: 24000 });
      let nextStartTime = 0;

      // Connect to Gemini Live
      const sessionPromise = liveClient.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
          },
          systemInstruction: 'You are a helpful AI operations assistant for a hospitality company. Speak Arabic.'
        },
        callbacks: {
          onopen: () => {
            console.log('Live Session Opened');
            // Setup Audio Input Processing
            if (!audioContextRef.current || !streamRef.current) return;
            
            const source = audioContextRef.current.createMediaStreamSource(streamRef.current);
            inputSourceRef.current = source;
            
            const processor = audioContextRef.current.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;
            
            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmData = convertFloat32ToInt16(inputData);
              const base64Data = arrayBufferToBase64(pcmData);
              
              sessionPromise.then(session => {
                session.sendRealtimeInput({
                  media: {
                    mimeType: 'audio/pcm;rate=16000',
                    data: base64Data
                  }
                });
              });
            };
            
            source.connect(processor);
            processor.connect(audioContextRef.current.destination);
          },
          onmessage: async (msg: LiveServerMessage) => {
            // Handle Audio Output
            const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (audioData) {
               const binaryString = atob(audioData);
               const len = binaryString.length;
               const bytes = new Uint8Array(len);
               for (let i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);
               
               // Decode raw PCM (assumed 24kHz from model config) to AudioBuffer
               // Cast bytes.buffer to ArrayBuffer to resolve TS error with SharedArrayBuffer
               const pcm16 = new Int16Array(bytes.buffer as ArrayBuffer);
               const float32 = new Float32Array(pcm16.length);
               for (let i = 0; i < pcm16.length; i++) float32[i] = pcm16[i] / 32768.0;

               const buffer = outputAudioContext.createBuffer(1, float32.length, 24000);
               buffer.getChannelData(0).set(float32);

               const source = outputAudioContext.createBufferSource();
               source.buffer = buffer;
               source.connect(outputAudioContext.destination);
               
               const currentTime = outputAudioContext.currentTime;
               if (nextStartTime < currentTime) nextStartTime = currentTime;
               source.start(nextStartTime);
               nextStartTime += buffer.duration;
            }
          },
          onclose: () => {
            console.log('Live Session Closed');
            stopLiveSession();
          },
          onerror: (err) => {
            console.error('Live Session Error', err);
            stopLiveSession();
          }
        }
      });
      
      liveSessionRef.current = sessionPromise;

    } catch (err) {
      console.error("Failed to start live session", err);
      setIsLiveActive(false);
    }
  };

  const stopLiveSession = () => {
    setIsLiveActive(false);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (inputSourceRef.current) {
      inputSourceRef.current.disconnect();
      inputSourceRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    // Note: session.close() is not available on the wrapper directly in some versions, 
    // but disconnecting the stream stops the flow. Ideally calling close on session if exposed.
  };

  // Helper for Audio conversion
  const convertFloat32ToInt16 = (float32Array: Float32Array) => {
    const int16Array = new Int16Array(float32Array.length);
    for (let i = 0; i < float32Array.length; i++) {
      let s = Math.max(-1, Math.min(1, float32Array[i]));
      int16Array[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }
    return int16Array.buffer;
  };

  const arrayBufferToBase64 = (buffer: ArrayBuffer) => {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  };

  return (
    <>
      {/* Floating Toggle Button */}
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          setIsDashboardView(false);
        }}
        className="fixed bottom-6 left-6 z-50 p-4 rounded-full bg-secondary text-strong  shadow-lg hover:shadow-xl transition-all transform hover:scale-110 flex items-center justify-center"
      >
        {isOpen ? <X size={24} /> : <Sparkles size={24} />}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-24 left-6 w-95 h-96 glass-panel rounded-2xl flex flex-col z-50 overflow-hidden shadow-2xl border border-white/40">
          
          {/* Header */}
          <div className="p-4 border-b border-white/30 bg-white/20 flex justify-between items-center backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-linear-to-br from-secondary to-purple-600 flex items-center justify-center text-on-accent">
                <Bot size={20} />
              </div>
              <div>
                <h3 className="font-bold text-gray-800">مساعد العمليات</h3>
                <div className="flex items-center gap-1">
                  <span className={`w-2 h-2 rounded-full ${isLiveActive ? 'bg-red-500 animate-pulse' : 'bg-green-500'}`} />
                  <span className="text-xs text-gray-600">{isLiveActive ? 'Live Audio' : 'Online'}</span>
                </div>
              </div>
            </div>
            
            {/* Mode Toggles */}
            <div className="flex gap-2">
               <button 
                onClick={() => setUseSearch(!useSearch)}
                className={`p-2 rounded-lg transition-colors ${useSearch ? 'bg-blue-100 text-blue-600' : 'text-gray-500 hover:'}`}
                title="Google Search Grounding"
              >
                <Search size={18} />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-white/30">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl p-3 ${
                    msg.role === 'user'
                      ? 'bg-primary text-strong rounded-br-none'
                      : 'bg-white text-gray-800 rounded-bl-none shadow-sm'
                  }`}
                >
                  {msg.type === 'image' && msg.attachment && (
                    <img src={msg.attachment} alt="Upload" className="w-full h-32 object-cover rounded-lg mb-2" />
                  )}
                  <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white p-3 rounded-2xl rounded-bl-none shadow-sm flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  <span className="text-xs text-gray-500">جاري المعالجة...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-4 bg-white/60 border-t border-white/40 backdrop-blur-md">
            {isLiveActive ? (
              <div className="flex flex-col items-center justify-center py-4 gap-4">
                <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center animate-pulse">
                  <Mic className="w-8 h-8 text-red-500" />
                </div>
                <p className="text-sm font-medium text-gray-600">جاري الاستماع... (Gemini Live)</p>
                <button 
                  onClick={stopLiveSession}
                  className="px-6 py-2 bg-red-500 text-on-accent rounded-full text-sm font-bold hover:bg-red-600 transition-colors"
                >
                  إنهاء المحادثة
                </button>
              </div>
            ) : (
              <div className="flex items-end gap-2">
                <div className="flex-1 bg-white rounded-xl border border-gray-200 focus-within:ring-2 focus-within:ring-primary/20 transition-all shadow-inner flex flex-col">
                  <textarea
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                    placeholder="اكتب رسالتك هنا..."
                    className="w-full bg-transparent p-3 text-sm focus:outline-none resize-none max-h-24 min-h-11"
                    rows={1}
                  />
                </div>
                
                <div className="flex flex-col gap-2">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2.5 rounded-xl bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
                    title="تحليل صورة"
                  >
                    <ImageIcon size={18} />
                  </button>
                  
                  <button
                    onClick={startLiveSession}
                    className="p-2.5 rounded-xl bg-gray-100 text-gray-600 hover:bg-red-50 hover:text-red-500 transition-colors"
                    title="محادثة صوتية مباشرة"
                  >
                    <Mic size={18} />
                  </button>
                  
                  <button
                    onClick={handleSendMessage}
                    disabled={!inputValue.trim() || isLoading}
                    className="p-2.5 rounded-xl bg-primary text-strong hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md"
                  >
                    <Send size={18} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default GeminiAssistant;

