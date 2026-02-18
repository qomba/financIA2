import React from 'react';
import { CheckIcon } from './Icons';

interface ConfirmationProps {
  type: 'income' | 'expense' | 'info';
  message?: string;
}

const Confirmation: React.FC<ConfirmationProps> = ({ type, message }) => {
  const getBgColor = () => {
    switch(type) {
      case 'income': return 'bg-accent-green';
      case 'expense': return 'bg-accent-red';
      case 'info': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  const defaultText = type === 'income' ? 'Ganho adicionado!' : 'Gasto adicionado!';
  const text = message || defaultText;

  return (
    <div 
      className={`flex items-center justify-center gap-2 w-fit mx-auto mt-3 px-4 py-2 rounded-full shadow-lg ${getBgColor()} animate-pop-in-and-out`}
      aria-live="polite"
    >
      <CheckIcon className="w-5 h-5 text-white" />
      <p className="text-white font-semibold text-sm">
        {text}
      </p>
    </div>
  );
};

export default Confirmation;