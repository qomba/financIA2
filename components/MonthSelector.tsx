
import React from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons';
import { MONTH_NAMES } from '../constants';

interface MonthSelectorProps {
  currentDate: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
}

const MonthSelector: React.FC<MonthSelectorProps> = ({ currentDate, onPrevMonth, onNextMonth }) => {
  return (
    <div className="flex items-center justify-between w-full py-4 mb-2 animate-fade-in">
      <button 
        onClick={onPrevMonth} 
        className="p-2 rounded-full hover:bg-white/50 text-secondary-text hover:text-primary-text transition-colors" 
        aria-label="Mês anterior"
      >
        <ChevronLeftIcon className="w-6 h-6" />
      </button>
      
      <div className="text-center">
        <h2 className="text-xl font-bold text-primary-text tracking-tight">
          {MONTH_NAMES[currentDate.getMonth()]}
        </h2>
        <p className="text-xs text-secondary-text font-medium opacity-80">
          {currentDate.getFullYear()}
        </p>
      </div>

      <button 
        onClick={onNextMonth} 
        className="p-2 rounded-full hover:bg-white/50 text-secondary-text hover:text-primary-text transition-colors" 
        aria-label="Próximo mês"
      >
        <ChevronRightIcon className="w-6 h-6" />
      </button>
    </div>
  );
};

export default MonthSelector;
