import React from 'react';

interface BalanceChartProps {
  income: number;
  expense: number;
  formatCurrency: (value: number) => string;
}

const BalanceChart: React.FC<BalanceChartProps> = ({ income, expense, formatCurrency }) => {
  const maxVal = Math.max(income, expense, 1); // Avoid division by zero
  const incomeHeight = (income / maxVal) * 100;
  const expenseHeight = (expense / maxVal) * 100;

  return (
    <div className="mt-8 p-6 bg-card-bg rounded-xl shadow-sm">
      <h3 className="text-lg font-bold mb-4 text-center">Balanço do Mês</h3>
      <div className="flex justify-around items-end h-56 space-x-4">
        {/* Income Bar */}
        <div className="flex flex-col items-center justify-end flex-1 h-full">
          <p className="text-sm font-semibold text-primary-text mb-1 h-6">{formatCurrency(income)}</p>
          <div 
            className="w-12 bg-accent-green rounded-t-lg transition-all duration-500"
            style={{ height: `${incomeHeight}%` }}
          ></div>
          <p className="mt-2 text-sm text-secondary-text">Ganhos</p>
        </div>

        {/* Expense Bar */}
        <div className="flex flex-col items-center justify-end flex-1 h-full">
          <p className="text-sm font-semibold text-primary-text mb-1 h-6">{formatCurrency(expense)}</p>
          <div 
            className="w-12 bg-accent-red rounded-t-lg transition-all duration-500"
            style={{ height: `${expenseHeight}%` }}
          ></div>
          <p className="mt-2 text-sm text-secondary-text">Gastos</p>
        </div>
      </div>
    </div>
  );
};

export default BalanceChart;