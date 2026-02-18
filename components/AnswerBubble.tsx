import React, { useState, useEffect, useRef } from 'react';

interface AnswerBubbleProps {
  answer: string;
  onDismiss: () => void;
}

const AnswerBubble: React.FC<AnswerBubbleProps> = ({ answer, onDismiss }) => {
  const [isExiting, setIsExiting] = useState(false);
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | 'up'>('up');
  const touchStartX = useRef<number | null>(null);
  const elementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setExitDirection('up');
      setIsExiting(true);
    }, 8000); // Auto-dismiss after 8 seconds

    const exitTimer = setTimeout(() => {
      onDismiss();
    }, 8500); // Allow time for exit animation

    return () => {
      clearTimeout(timer);
      clearTimeout(exitTimer);
    };
  }, [onDismiss]);

  const handleDismiss = (direction: 'left' | 'right' | 'up') => {
    setExitDirection(direction);
    setIsExiting(true);
    setTimeout(onDismiss, 500); // Match animation duration
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || !elementRef.current) return;
    const touchCurrentX = e.targetTouches[0].clientX;
    const diffX = touchCurrentX - touchStartX.current;
    elementRef.current.style.transform = `translateX(${diffX}px)`;
  };
  
  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || !elementRef.current) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diffX = touchEndX - touchStartX.current;

    if (Math.abs(diffX) > 100) { // Swipe threshold
      handleDismiss(diffX > 0 ? 'right' : 'left');
    } else {
      // Reset position if not swiped far enough
      elementRef.current.style.transform = 'translateX(0)';
    }
    touchStartX.current = null;
  };

  const animationClass = isExiting
    ? exitDirection === 'left' ? 'animate-slide-out-left' :
      exitDirection === 'right' ? 'animate-slide-out-right' : 'animate-fade-out-and-slide-up'
    : 'animate-slide-in-up';

  return (
    <div
      ref={elementRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className={`w-full max-w-lg mx-auto mt-4 p-4 bg-blue-500 text-white rounded-xl shadow-lg cursor-grab ${animationClass}`}
      role="alert"
    >
      <p className="text-sm">{answer}</p>
    </div>
  );
};

export default AnswerBubble;