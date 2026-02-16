import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, Loader2, X, Image as ImageIcon } from 'lucide-react';
import { generateFastResponse, generateWithSearch, analyzeImage } from '../services/geminiService';
import { useChat, ChatMessage } from '../context/ChatContext';

interface DashboardChatProps {
  compact?: boolean;
}

const DashboardChat: React.FC<DashboardChatProps> = ({ compact = false }) => {
  const { messages, addMessage, isDashboardView } = useChat();
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [useSearch, setUseSearch] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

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

  if (!isDashboardView) return null;

  return (
    <div className="card-glass rounded-2xl flex flex-col overflow-hidden shadow-deep border border-white/40 h-full">
      {/* Header */}
      <div className="p-4 border-b border-white/30 rounded-lg flex justify-between items-center backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-linear-to-br from-secondary to-purple-600 flex items-center justify-center text-on-accent shadow-md">
            <Bot size={20} />
          </div>
          <div>
            <h3 className="font-bold text-glass  text-base">مساعد العمليات</h3>
            <p className="text-xs text-glass-600 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500" />
              متصل
            </p>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar flex flex-col">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[75%] px-3 py-2 rounded-lg text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-secondary text-strong rounded-tr-none'
                  : 'bg-glass-muted text-glass rounded-tl-none'
              }`}
            >
              {msg.type === 'image' && msg.attachment && (
                <img src={msg.attachment} alt="Uploaded" className="max-w-full rounded mb-2 max-h-24" />
              )}
              <p>{msg.content}</p>
              <span className={`text-xs mt-1 block ${msg.role === 'user' ? 'text-strong/70' : 'text-glass-600'}`}>
                {msg.timestamp.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-glass-muted text-glass px-4 py-3 rounded-lg rounded-tl-none">
              <Loader2 className="w-4 h-4 animate-spin" />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-3 border-t backdrop-blur-md space-y-2">
        {/* Input Row */}
        <div className="flex gap-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-1.5 rounded-lg hover:bg-glass-200 text-glass-600 transition-colors"
            title="إرسال صورة"
          >
            <ImageIcon size={16} />
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageUpload}
            accept="image/*"
            className="hidden"
          />
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder="اكتب رسالتك..."
            className="flex-1 px-2 py-1.5 rounded-lg border border-glass-200 focus:outline-none focus:border-secondary text-xs"
            disabled={isLoading}
          />
          <button
            onClick={handleSendMessage}
            disabled={isLoading || !inputValue.trim()}
            className="p-1.5 rounded-lg bg-secondary text-strong hover:shadow-lg disabled:opacity-50 transition-all"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default DashboardChat;


