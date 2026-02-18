import React from 'react';

interface CategoryChartProps {
  expensesByCategory: { [key: string]: number };
  formatCurrency: (value: number) => string;
}

const COLORS = [
  'bg-blue-400',
  'bg-emerald-400',
  'bg-amber-400',
  'bg-indigo-400',
  'bg-pink-400',
  'bg-sky-400',
  'bg-fuchsia-400',
];

const CategoryChart: React.FC<CategoryChartProps> = ({ expensesByCategory, formatCurrency }) => {
  // Fix: Add type assertion for Object.values as it can be inferred as unknown[], causing type errors in reduce.
  const totalExpenses: number = (Object.values(expensesByCategory) as number[]).reduce((sum: number, amount: number) => sum + amount, 0);
  
  // Fix: Add type assertion for Object.entries as it can be inferred as [string, unknown][], causing type errors.
  const sortedCategories: [string, number][] = (Object.entries(expensesByCategory) as [string, number][]).sort(
    (a: [string, number], b: [string, number]) => b[1] - a[1]
  );

  if (totalExpenses === 0) {
    return null;
  }

  return (
    <div className="mt-8 p-6 bg-card-bg rounded-xl shadow-sm">
      <h3 className="text-lg font-bold mb-4 text-center">Gastos por Categoria</h3>
      <div className="space-y-4">
        {sortedCategories.map(([category, amount], index) => {
          const percentage = (amount / totalExpenses) * 100;
          const color = COLORS[index % COLORS.length];

          return (
            <div key={category}>
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm font-medium text-primary-text">{category}</span>
                <span className="text-sm font-semibold text-primary-text">{formatCurrency(amount)}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div 
                  className={`${color} h-2.5 rounded-full transition-all duration-500`} 
                  style={{ width: `${percentage}%` }}
                ></div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CategoryChart;