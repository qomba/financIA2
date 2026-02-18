import React, { useState, useRef } from 'react';
import { SignOutIcon } from './Icons';

interface BalanceCarouselProps {
  monthlyBalance: number;
  totalBalance: number;
  formatCurrency: (value: number) => string;
  onSignOut: () => void;
}

const BalanceCarousel: React.FC<BalanceCarouselProps> = ({ monthlyBalance, totalBalance, formatCurrency, onSignOut }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diffX = touchEndX - touchStartX.current;

    // Swipe threshold
    if (Math.abs(diffX) > 50) {
      if (diffX < 0 && activeIndex === 0) {
        // Swiped left
        setActiveIndex(1);
      } else if (diffX > 0 && activeIndex === 1) {
        // Swiped right
        setActiveIndex(0);
      }
    }
    touchStartX.current = null;
  };
  
  const balances = [
    { title: 'Saldo do Mês', value: monthlyBalance },
    { title: 'Saldo Geral', value: totalBalance },
  ];

  return (
    <header 
      className="text-center mb-4 w-full relative"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
        <button
            onClick={onSignOut}
            className="absolute top-0 right-0 p-2 text-secondary-text hover:text-primary-text transition-colors"
            aria-label="Sair da conta"
        >
            <SignOutIcon className="w-6 h-6" />
        </button>
      <div className="overflow-hidden pt-8">
        <div 
          className="flex transition-transform duration-300 ease-in-out"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {balances.map((balance, index) => (
            <div key={index} className="w-full flex-shrink-0">
              <h2 className="text-lg text-secondary-text">{balance.title}</h2>
              <p className={`text-4xl font-bold ${balance.value >= 0 ? 'text-accent-green' : 'text-accent-red'}`}>
                {formatCurrency(balance.value)}
              </p>
            </div>
          ))}
        </div>
      </div>
      <div className="flex justify-center items-center gap-2 mt-2">
        {balances.map((_, index) => (
            <button
                key={index}
                onClick={() => setActiveIndex(index)}
                className={`w-2 h-2 rounded-full transition-colors ${activeIndex === index ? 'bg-primary-text' : 'bg-gray-400'}`}
                aria-label={`Ir para ${balances[index].title}`}
            />
        ))}
      </div>
    </header>
  );
};

export default BalanceCarousel;