import React from 'react';

interface RecurringConfirmationModalProps {
  onConfirm: (isConfirmed: boolean) => void;
  transactionType: 'income' | 'expense';
}

const RecurringConfirmationModal: React.FC<RecurringConfirmationModalProps> = ({ onConfirm, transactionType }) => {
  
  const title = transactionType === 'income' 
    ? "Este é um ganho recorrente?" 
    : "Este é um gasto recorrente?";

  return (
    <div 
      className={`w-full max-w-md mx-auto mt-3 px-4 py-3 rounded-xl shadow-lg bg-card-bg border border-gray-200 transform transition-all duration-300 ease-in-out opacity-100 translate-y-0`}
      aria-live="polite"
      role="alert"
    >
      <p className="text-primary-text text-sm text-center font-semibold mb-2">
        {title}
      </p>
      <div className="flex justify-center gap-2">
        <button
          onClick={() => onConfirm(true)}
          className="bg-emerald-100 text-emerald-600 font-bold uppercase rounded-full px-4 py-1.5 text-xs hover:bg-emerald-200 transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-400"
          aria-label="Confirmar que é uma transação recorrente"
        >
          Sim, todo mês
        </button>
        <button
          onClick={() => onConfirm(false)}
          className="bg-gray-200 text-gray-700 font-bold uppercase rounded-full px-4 py-1.5 text-xs hover:bg-gray-300 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-400"
          aria-label="Confirmar que não é uma transação recorrente"
        >
          Não, só uma vez
        </button>
      </div>
    </div>
  );
};

export default RecurringConfirmationModal;