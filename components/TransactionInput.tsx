
import React, { useState, useEffect } from 'react';
import { SparklesIcon } from './Icons';

interface TransactionInputProps {
  onProcessInput: (text: string) => void;
  onCancel: () => void;
  loading: boolean;
}

const placeholderExamples = [
  'Ex: 25 reais no McDonalds hoje',
  'Ex: Salário de 5000 reais',
  'Ex: Quanto gastei com transporte este mês?',
  'Ex: 150 reais em 3x na C&A',
  'Ex: Cancelar assinatura Netflix',
  'Ex: Remover Spotify',
];

const TransactionInput: React.FC<TransactionInputProps> = ({ onProcessInput, onCancel, loading }) => {
  const [text, setText] = useState('');
  const [placeholder, setPlaceholder] = useState(placeholderExamples[0]);
  const [placeholderVisible, setPlaceholderVisible] = useState(true);

  useEffect(() => {
    // Full cycle: 3s visible + 0.5s fade-out + 0.5s fade-in = 4s total per example.
    const interval = setInterval(() => {
      // Start fade-out
      setPlaceholderVisible(false);

      // After fade-out animation completes (500ms), change text and start fade-in
      setTimeout(() => {
        setPlaceholder(currentPlaceholder => {
          const currentIndex = placeholderExamples.indexOf(currentPlaceholder);
          const nextIndex = (currentIndex + 1) % placeholderExamples.length;
          return placeholderExamples[nextIndex];
        });
        // Trigger fade-in
        setPlaceholderVisible(true);
      }, 500); // This must match the transition duration
    }, 4000); // Interval triggers the change every 4 seconds

    return () => clearInterval(interval); // Cleanup on component unmount
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || loading) return;
    onProcessInput(text);
    setText('');
  };

  return (
    <form onSubmit={handleSubmit} className="relative z-20">
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        className={`w-full p-4 pr-12 bg-card-bg border border-gray-300 rounded-full text-primary-text placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-focus-accent transition-all shadow-sm placeholder:transition-opacity placeholder:duration-500 placeholder:ease-in-out ${placeholderVisible ? 'placeholder:opacity-100' : 'placeholder:opacity-0'}`}
        disabled={loading}
        aria-label="Adicionar transação ou fazer pergunta"
      />
      <button 
        type="submit" 
        className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-accent-green hover:bg-emerald-500 transition-colors disabled:bg-gray-400" 
        disabled={loading || !text.trim()}
        aria-label="Processar entrada"
      >
        <SparklesIcon className="w-5 h-5 text-white" />
      </button>

      {loading && (
        <div className="absolute inset-0 bg-card-bg/95 backdrop-blur-sm rounded-full flex items-center justify-between px-6 text-primary-text font-semibold animate-fade-in border border-focus-accent" aria-label="Processando entrada" role="status">
          <div className="flex items-center">
             <span className="mr-1">Processando</span>
             <span className="inline-block w-4 text-left after:content-['.'] after:animate-ellipsis"></span>
          </div>
          <button 
            type="button" 
            onClick={onCancel}
            className="text-xs bg-red-100 text-red-600 px-3 py-1.5 rounded-full hover:bg-red-200 transition-colors font-bold uppercase tracking-wide"
          >
            Cancelar
          </button>
        </div>
      )}
    </form>
  );
};

export default TransactionInput;
