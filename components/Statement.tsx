
import React, { useMemo, useRef, TouchEvent, useState } from 'react';
import { Transaction } from '../types';
import TransactionItem from './TransactionItem';
import BalanceChart from './BalanceChart';
import CategoryChart from './CategoryChart';
import AnnualBalanceChart from './AnnualBalanceChart';
import { ChevronDownIcon, ChevronUpIcon, LoaderIcon } from './Icons';

interface StatementProps {
  transactions: Transaction[];
  currentDate: Date;
  setCurrentDate: (date: Date) => void;
  formatCurrency: (value: number) => string;
  onUpdateTransaction: (transaction: Transaction) => void;
  onDeleteTransaction: (id: string, scope: 'one' | 'future') => void;
  onLoadMore: () => void;
  hasMore: boolean;
  loadingMore: boolean;
  onMonthChange: (direction: 'prev' | 'next') => void;
}

const Statement: React.FC<StatementProps> = ({ 
    transactions, 
    currentDate, 
    formatCurrency, 
    onUpdateTransaction, 
    onDeleteTransaction,
    onLoadMore,
    hasMore,
    loadingMore,
    onMonthChange
}) => {
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const [isAnalyticsVisible, setIsAnalyticsVisible] = useState(false);
  const [selectedTransactionId, setSelectedTransactionId] = useState<string | null>(null);

  const currentMonthTransactions = useMemo(() => {
    return transactions
      .filter(t => {
        const transactionDate = new Date(t.date + 'T12:00:00Z');
        return transactionDate.getUTCFullYear() === currentDate.getUTCFullYear() &&
               transactionDate.getUTCMonth() === currentDate.getUTCMonth();
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, currentDate]);

  const monthlySummary = useMemo(() => {
    return currentMonthTransactions.reduce((acc, t) => {
      if (t.type === 'income') {
        acc.income += t.amount;
      } else {
        acc.expense += t.amount;
      }
      return acc;
    }, { income: 0, expense: 0 });
  }, [currentMonthTransactions]);

  const categoryExpenses = useMemo(() => {
    return currentMonthTransactions
      .filter(t => t.type === 'expense')
      .reduce((acc, t) => {
        const category = t.superCategory || 'Outros';
        if (!acc[category]) {
          acc[category] = 0;
        }
        acc[category] += t.amount;
        return acc;
      }, {} as { [key: string]: number });
  }, [currentMonthTransactions]);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.targetTouches[0].clientX;
    touchStartY.current = e.targetTouches[0].clientY;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;

    const diffX = touchStartX.current - touchEndX;
    const diffY = touchStartY.current - touchEndY;

    if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 50) {
      if (diffX > 0) {
        onMonthChange('next');
      } else {
        onMonthChange('prev');
      }
    }

    touchStartX.current = null;
    touchStartY.current = null;
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="animate-fade-in"
    >
      <div className="space-y-3 mt-4">
          {currentMonthTransactions.length > 0 ? (
            currentMonthTransactions.map(t => (
              <TransactionItem 
                key={t.id} 
                transaction={t} 
                formatCurrency={formatCurrency}
                isSelected={t.id === selectedTransactionId}
                onSelect={setSelectedTransactionId}
                onUpdate={onUpdateTransaction}
                onDelete={onDeleteTransaction} 
              />
            ))
          ) : (
            <p className="text-center text-secondary-text py-8">Nenhuma transação registrada para este mês.</p>
          )}
        </div>

        {hasMore && (
          <div className="text-center mt-6">
            <button
              onClick={onLoadMore}
              disabled={loadingMore}
              className="px-6 py-2 text-sm font-semibold rounded-full text-white bg-focus-accent hover:bg-blue-500 transition-colors disabled:bg-gray-400 flex items-center justify-center mx-auto"
            >
              {loadingMore ? (
                <>
                  <LoaderIcon className="w-5 h-5 mr-2 animate-spin" />
                  Carregando...
                </>
              ) : (
                'Carregar Mais'
              )}
            </button>
          </div>
        )}

        <div className="mt-8 text-center pb-8">
            <button
                onClick={() => setIsAnalyticsVisible(!isAnalyticsVisible)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-primary-text bg-card-bg rounded-full shadow-sm hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-focus-accent"
                aria-expanded={isAnalyticsVisible}
                aria-controls="analytics-section"
            >
                <span>{isAnalyticsVisible ? 'Ocultar Análise' : 'Ver Análise Detalhada'}</span>
                {isAnalyticsVisible ? <ChevronUpIcon className="w-4 h-4" /> : <ChevronDownIcon className="w-4 h-4" />}
            </button>
        </div>
        
        <div
          id="analytics-section"
          className="grid transition-[grid-template-rows] duration-500 ease-in-out"
          style={{ gridTemplateRows: isAnalyticsVisible ? '1fr' : '0fr' }}
        >
            <div className="overflow-hidden">
                <div className={isAnalyticsVisible ? 'animate-slide-in-up' : ''}>
                  <div className="flex justify-around bg-card-bg p-4 rounded-xl mt-8 shadow-sm">
                    <div className="text-center">
                      <p className="text-sm text-secondary-text">Saiu</p>
                      <p className="text-lg font-semibold text-accent-red">{formatCurrency(monthlySummary.expense)}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm text-secondary-text">Entrou</p>
                      <p className="text-lg font-semibold text-accent-green">{formatCurrency(monthlySummary.income)}</p>
                    </div>
                  </div>

                  {Object.keys(categoryExpenses).length > 0 &&
                      <CategoryChart expensesByCategory={categoryExpenses} formatCurrency={formatCurrency} />
                  }
                  <AnnualBalanceChart
                      transactions={transactions}
                      currentYear={currentDate.getFullYear()}
                      formatCurrency={formatCurrency}
                  />
                  {currentMonthTransactions.length > 0 && 
                      <BalanceChart 
                          income={monthlySummary.income} 
                          expense={monthlySummary.expense}
                          formatCurrency={formatCurrency}
                      />
                  }
                </div>
            </div>
        </div>
    </div>
  );
};

export default Statement;
