import React from 'react';
import { useTranslation } from '../i18n/useTranslation';
import { Globe } from 'lucide-react';

export const LanguageSwitcher: React.FC = () => {
  const { language, setLanguage } = useTranslation();

  return (
    <div className="flex items-center gap-0 p-0 bg-glass-100 rounded-lg border border-border-glass">
      <button
        onClick={() => setLanguage('ar')}
        className={`px-3 py-1 rounded text-sm font-medium transition-all ${
          language === 'ar'
            ? 'bg-brand-500 text-on-accent'
            : 'text-glass-muted hover:text-strong'
        }`}
      >
        Ar
      </button>
      <button
        onClick={() => setLanguage('en')}
        className={`px-3 py-1 rounded text-sm font-medium transition-all ${
          language === 'en'
            ? 'bg-brand-500 text-on-accent'
            : 'text-glass-muted hover:text-strong'
        }`}
      >
        En
      </button>
    </div>
  );
};

export default LanguageSwitcher;


