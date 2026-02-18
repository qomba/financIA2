import React from 'react';
import { GeminiTransactionResponse } from '../services/geminiService';

interface InstallmentConfirmationProps {
  transaction: GeminiTransactionResponse | null;
  onConfirm: (isTotalAmount: boolean) => void;
  formatCurrency: (value: number) => string;
}

const InstallmentConfirmation: React.FC<InstallmentConfirmationProps> = ({ transaction, onConfirm, formatCurrency }) => {
  if (!transaction) {
    return null;
  }

  return (
    <div 
      className={`w-full max-w-md mx-auto mt-3 px-4 py-3 rounded-xl shadow-lg bg-card-bg border border-gray-200 transform transition-all duration-300 ease-in-out opacity-100 translate-y-0`}
      aria-live="polite"
      role="alert"
    >
      <p className="text-primary-text text-sm text-center leading-relaxed">
        O valor de <strong className="font-bold">{formatCurrency(transaction.amount)}</strong> é a{' '}
        <button
          onClick={() => onConfirm(false)}
          className="bg-blue-100 text-blue-600 font-bold uppercase rounded-full px-3 py-1 text-xs hover:bg-blue-200 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 mx-1"
          aria-label="Confirmar que este é o valor de cada parcela"
        >
          PARCELA
        </button>
        {' '}ou o{' '}
        <button
          onClick={() => onConfirm(true)}
          className="bg-emerald-100 text-emerald-600 font-bold uppercase rounded-full px-3 py-1 text-xs hover:bg-emerald-200 transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-400 mx-1"
          aria-label="Confirmar que este é o valor total da compra"
        >
          VALOR TOTAL
        </button>
        {' '}do produto?
      </p>
    </div>
  );
};

export default InstallmentConfirmation;