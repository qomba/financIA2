import React, { useMemo } from 'react';
import { Transaction } from '../types';
import { MONTH_NAMES } from '../constants';

interface AnnualBalanceChartProps {
  transactions: Transaction[];
  currentYear: number;
  formatCurrency: (value: number) => string;
}

const AnnualBalanceChart: React.FC<AnnualBalanceChartProps> = ({ transactions, currentYear, formatCurrency }) => {
  const annualData = useMemo(() => {
    const data = Array.from({ length: 12 }, (_, i) => ({
      month: MONTH_NAMES[i].substring(0, 3),
      balance: 0,
    }));

    transactions.forEach(t => {
      // Use UTC dates to prevent timezone issues
      const transactionDate = new Date(t.date + 'T12:00:00Z');
      if (transactionDate.getUTCFullYear() === currentYear) {
        const monthIndex = transactionDate.getUTCMonth();
        if (t.type === 'income') {
          data[monthIndex].balance += t.amount;
        } else {
          data[monthIndex].balance -= t.amount;
        }
      }
    });

    return data;
  }, [transactions, currentYear]);

  const maxAbsoluteBalance = useMemo(() => {
    const max = Math.max(...annualData.map(d => Math.abs(d.balance)));
    return max === 0 ? 1 : max; // Avoid division by zero
  }, [annualData]);

  const hasData = useMemo(() => annualData.some(d => d.balance !== 0), [annualData]);

  if (!hasData) {
    return null;
  }

  return (
    <div className="mt-8 p-6 bg-card-bg rounded-xl shadow-sm">
      <h3 className="text-lg font-bold mb-6 text-center">Balanço Anual ({currentYear})</h3>
      <div className="flex justify-between items-end h-64 space-x-1 md:space-x-2 text-center">
        {annualData.map(({ month, balance }) => {
          const barHeight = (Math.abs(balance) / maxAbsoluteBalance) * 100;
          const barColor = balance >= 0 ? 'bg-accent-green' : 'bg-accent-red';

          return (
            <div key={month} className="flex flex-col items-center justify-end flex-1 h-full">
              <div className="flex items-end h-full w-full justify-center">
                <div
                  className={`w-full ${barColor} rounded-t-md transition-all duration-500`}
                  style={{ height: `${barHeight}%` }}
                  title={`Balanço: ${formatCurrency(balance)}`}
                ></div>
              </div>
              <p className="mt-2 text-xs text-secondary-text font-medium">{month}</p>
            </div>
          );
        })}
      </div>
       <div className="flex justify-center items-center gap-4 mt-4 text-sm">
            <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-accent-green"></div>
                <span>Positivo</span>
            </div>
            <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-accent-red"></div>
                <span>Negativo</span>
            </div>
        </div>
    </div>
  );
};

export default AnnualBalanceChart;