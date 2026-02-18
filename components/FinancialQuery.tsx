import React, { useState } from 'react';
import { QuestionMarkCircleIcon } from './Icons';

interface FinancialQueryProps {
  onQuerySubmit: (query: string) => void;
  loading: boolean;
}

const FinancialQuery: React.FC<FinancialQueryProps> = ({ onQuerySubmit, loading }) => {
  const [query, setQuery] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || loading) return;
    onQuerySubmit(query);
    setQuery('');
  };

  return (
    <form onSubmit={handleSubmit} className="relative">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder='Quanto gastei com comida este mês?'
        className="w-full p-4 pr-12 bg-card-bg border border-gray-300 rounded-full text-primary-text placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-focus-accent transition-all shadow-sm"
        disabled={loading}
        aria-label="Pergunte sobre suas finanças"
      />
      <button 
        type="submit" 
        className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-focus-accent hover:bg-blue-500 transition-colors disabled:bg-gray-400" 
        disabled={loading || !query.trim()}
        aria-label="Enviar pergunta"
      >
        <QuestionMarkCircleIcon className="w-5 h-5 text-white" />
      </button>

      {loading && (
        <div className="absolute inset-0 bg-card-bg/90 backdrop-blur-sm rounded-full flex items-center justify-center text-primary-text font-semibold animate-fade-in" aria-label="Processando pergunta" role="status">
          <p>
            Analisando<span className="inline-block w-12 text-left after:content-['.'] after:animate-ellipsis"></span>
          </p>
        </div>
      )}
    </form>
  );
};

export default FinancialQuery;