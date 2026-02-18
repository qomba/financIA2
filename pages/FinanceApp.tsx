
import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { User, db } from '../services/firebase';
import { Transaction } from '../types';
import { processNaturalLanguageInput, answerFinancialQuery, GeminiTransactionResponse } from '../services/geminiService';
import { 
    addTransaction, 
    getTransactions, 
    updateTransaction, 
    cancelFutureRecurringTransactions,
    deleteSingleTransaction,
    writeBatch,
    doc,
    collection
} from '../services/firebase';
import { MONTH_NAMES } from '../constants';

import TransactionInput from '../components/TransactionInput';
import Statement from '../components/Statement';
import Confirmation from '../components/Confirmation';
import InstallmentConfirmation from '../components/InstallmentModal';
import RecurringConfirmationModal from '../components/RecurringConfirmationModal';
import { ArrowDownIcon, LoaderIcon } from '../components/Icons';
import BalanceCarousel from '../components/BalanceCarousel';
import AnswerBubble from '../components/AnswerBubble';
import MonthSelector from '../components/MonthSelector';

interface FinanceAppProps {
    user: User;
    onSignOut: () => void;
}

const TRANSACTIONS_PER_PAGE = 25;

const FinanceApp: React.FC<FinanceAppProps> = ({ user, onSignOut }) => {
  // --- STATE HOOKS ---
  // Inicializa sempre com a data atual (mês corrente)
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{key: number; type: 'income' | 'expense' | 'info'; message?: string} | null>(null);
  const [pendingInstallment, setPendingInstallment] = useState<GeminiTransactionResponse | null>(null);
  const [pendingRecurring, setPendingRecurring] = useState<GeminiTransactionResponse | null>(null);
  const [lastTransaction, setLastTransaction] = useState<any | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [queryAnswer, setQueryAnswer] = useState<string | null>(null);
  
  // Ref to track if the current processing request is still active
  const isRequestActive = useRef(false);

  // --- MEMOIZED VALUES ---
  const totalBalance = useMemo(() => {
    return transactions.reduce((acc, t) => {
      return t.type === 'income' ? acc + t.amount : acc - t.amount;
    }, 0);
  }, [transactions]);

  const monthlyBalance = useMemo(() => {
    const { income, expense } = transactions
      .filter(t => {
        const transactionDate = new Date(t.date + 'T12:00:00Z');
        return transactionDate.getUTCFullYear() === currentDate.getUTCFullYear() &&
               transactionDate.getUTCMonth() === currentDate.getUTCMonth();
      })
      .reduce((acc, t) => {
        if (t.type === 'income') acc.income += t.amount;
        else acc.expense += t.amount;
        return acc;
      }, { income: 0, expense: 0 });
    return income - expense;
  }, [transactions, currentDate]);

  // --- HELPER FUNCTIONS ---
  const formatCurrency = useCallback((value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  }, []);
  
  const sortTransactions = (arr: Transaction[]) => [...arr].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const showConfirmation = useCallback((type: 'income' | 'expense' | 'info', message?: string) => {
    setConfirmation({ key: Date.now(), type, message });
    setTimeout(() => setConfirmation(null), 3000);
  }, []);

  const changeMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + (direction === 'next' ? 1 : -1));
    setCurrentDate(newDate);
  };

  const handleConfirmInstallment = useCallback(async (isTotalAmount: boolean) => {
    if (!pendingInstallment || !user) return;

    setLoading(true);
    const { installmentsTotal, isRecurring, intent, ...transactionData } = pendingInstallment;
    const baseDate = new Date(transactionData.date + 'T12:00:00Z');
    
    const amountPerInstallment = isTotalAmount
        ? transactionData.amount / installmentsTotal
        : transactionData.amount;

    const batch = writeBatch(db);
    const newInstallments: Transaction[] = [];
    const transactionsCollection = collection(db, 'users', user.uid, 'transactions');

    for (let i = 0; i < installmentsTotal; i++) {
        const installmentDate = new Date(baseDate);
        installmentDate.setUTCMonth(baseDate.getUTCMonth() + i);
        
        const newDocRef = doc(transactionsCollection);
        const newTransactionData: Omit<Transaction, 'id'> = {
            ...transactionData,
            amount: amountPerInstallment,
            date: installmentDate.toISOString().split('T')[0],
            installments: { current: i + 1, total: installmentsTotal },
        };
        batch.set(newDocRef, newTransactionData);
        newInstallments.push({ id: newDocRef.id, ...newTransactionData } as Transaction);
    }
    
    await batch.commit();
    
    setTransactions(prev => sortTransactions([...prev, ...newInstallments]));
    setCurrentDate(baseDate);
    showConfirmation(transactionData.type);
    setPendingInstallment(null);
    setLoading(false);
  }, [pendingInstallment, user, showConfirmation]);

  const handleConfirmRecurring = useCallback(async (isConfirmed: boolean) => {
    if (!pendingRecurring || !user) return;
    
    setLoading(true);
    const { isRecurring, installmentsTotal, intent, ...transactionData } = pendingRecurring;
    const baseDate = new Date(transactionData.date + 'T12:00:00Z');

    if (isConfirmed) {
        const batch = writeBatch(db);
        const newRecurringTransactions: Transaction[] = [];
        const recurringId = crypto.randomUUID();
        const transactionsCollection = collection(db, 'users', user.uid, 'transactions');
        
        for (let i = 0; i < 12; i++) {
            const d = new Date(baseDate);
            const recurringDate = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + i, d.getUTCDate(), 12, 0, 0));
            
            const newDocRef = doc(transactionsCollection);
            const newTransactionData: Omit<Transaction, 'id'> = {
                ...transactionData,
                date: recurringDate.toISOString().split('T')[0],
                isRecurring: true,
                recurringId: recurringId,
            };
            batch.set(newDocRef, newTransactionData);
            newRecurringTransactions.push({ id: newDocRef.id, ...newTransactionData } as Transaction);
        }
        await batch.commit();
        setTransactions(prev => sortTransactions([...prev, ...newRecurringTransactions]));
    } else {
        const newTransactionData = {
            ...transactionData,
            date: baseDate.toISOString().split('T')[0],
        };
        const newTransaction = await addTransaction(user.uid, newTransactionData);
        setTransactions(prev => sortTransactions([newTransaction, ...prev]));
    }
    
    setCurrentDate(baseDate);
    showConfirmation(transactionData.type);
    setPendingRecurring(null);
    setLoading(false);
  }, [pendingRecurring, user, showConfirmation]);

  const handleCancelSubscription = useCallback(async (description: string) => {
    if (!user) return;
    const descriptionLower = description.toLowerCase();
    
    // Procura transações recorrentes com nome similar
    const targetTransaction = transactions.find(
        t => t.isRecurring && t.recurringId && t.description.toLowerCase().includes(descriptionLower)
    );

    if (!targetTransaction || !targetTransaction.recurringId) {
        setError(`Não encontrei nenhuma assinatura ativa com o nome "${description}".`);
        setTimeout(() => setError(null), 3500);
        return;
    }
    
    // Define a data de corte baseada no mês que o usuário está VISUALIZANDO
    const startOfMonth = new Date(Date.UTC(currentDate.getFullYear(), currentDate.getMonth(), 1));
    const effectiveFromDate = startOfMonth.toISOString().split('T')[0];

    const recurringIdToDelete = targetTransaction.recurringId;
    await cancelFutureRecurringTransactions(user.uid, recurringIdToDelete, effectiveFromDate);
    
    // Atualiza o estado local
    setTransactions(prev => prev.filter(t => {
      if (t.recurringId === recurringIdToDelete) {
        return t.date < effectiveFromDate;
      }
      return true;
    }));

    showConfirmation('info', `Assinatura "${targetTransaction.description}" cancelada a partir de ${MONTH_NAMES[currentDate.getMonth()]}.`);
}, [user, transactions, currentDate, showConfirmation]);

  const handleProcessInput = useCallback(async (text: string) => {
    if (!user) return;
    setLoading(true);
    isRequestActive.current = true;
    setError(null);
    setPendingInstallment(null);
    setPendingRecurring(null);
    setQueryAnswer(null);

    try {
      const result = await processNaturalLanguageInput(text);
      
      if (!isRequestActive.current) return;

      switch(result.intent) {
        case 'add_transaction': {
            if (!result.transaction) {
                throw new Error("Dados da transação ausentes.");
            }
            const geminiResponse: GeminiTransactionResponse = { intent: 'add', ...result.transaction };
            const { installmentsTotal, isRecurring, ...transactionData } = geminiResponse;
            
            if (installmentsTotal > 1) {
              setPendingInstallment(geminiResponse);
            } else if (isRecurring) {
              setPendingRecurring(geminiResponse);
            } else {
              const baseDate = new Date(transactionData.date + 'T12:00:00Z');
              const newTransactionData = { ...transactionData, date: baseDate.toISOString().split('T')[0] };
              const newTransaction = await addTransaction(user.uid, newTransactionData);
              setTransactions(prev => sortTransactions([newTransaction, ...prev]));
              
              if (baseDate.getMonth() !== currentDate.getMonth() || baseDate.getFullYear() !== currentDate.getFullYear()) {
                  setCurrentDate(baseDate);
              }
              
              showConfirmation(transactionData.type);
            }
            break;
        }
        case 'cancel_transaction': {
            if (result.transaction?.description) {
                await handleCancelSubscription(result.transaction.description);
            } else {
                throw new Error("Descrição para cancelamento ausente.");
            }
            break;
        }
        case 'ask_query': {
            if (result.query) {
                const answer = await answerFinancialQuery(result.query, transactions);
                if (isRequestActive.current) {
                    setQueryAnswer(answer);
                }
            } else {
                 throw new Error("Pergunta ausente.");
            }
            break;
        }
        default:
            throw new Error(`Intenção desconhecida`);
      }
    } catch (err) {
      if (isRequestActive.current) {
        setError('Não entendi. Tente "20 reais lanche" ou "remover netflix".');
        console.error(err);
      }
    } finally {
      if (isRequestActive.current) {
        setLoading(false);
      }
    }
  }, [user, transactions, handleCancelSubscription, showConfirmation, currentDate]);

  const handleCancelRequest = useCallback(() => {
    isRequestActive.current = false;
    setLoading(false);
    setError(null);
  }, []);

  const handleUpdateTransaction = useCallback(async (updatedTransaction: Transaction) => {
    if (!user) return;
    await updateTransaction(user.uid, updatedTransaction.id, updatedTransaction);
    setTransactions(prev =>
        prev.map(t => (t.id === updatedTransaction.id ? updatedTransaction : t))
    );
  }, [user]);

  const handleDeleteTransaction = useCallback(async (id: string, scope: 'one' | 'future' = 'one') => {
      if (!user) return;
      const transactionToDelete = transactions.find(t => t.id === id);
      if (!transactionToDelete) return;

      try {
        if (scope === 'future' && transactionToDelete.isRecurring && transactionToDelete.recurringId) {
            const recurringIdToDelete = transactionToDelete.recurringId;
            const dateThreshold = transactionToDelete.date;
            await cancelFutureRecurringTransactions(user.uid, recurringIdToDelete, dateThreshold);
            setTransactions(prev => prev.filter(t => {
              if (t.recurringId === recurringIdToDelete) {
                  return t.date < dateThreshold;
              }
              return true;
            }));
            showConfirmation('info', `Assinatura cancelada.`);
        } else {
            await deleteSingleTransaction(user.uid, id);
            setTransactions(prev => prev.filter(t => t.id !== id));
            showConfirmation('info', `Transação excluída.`);
        }
      } catch (err) {
          console.error("Erro ao excluir:", err);
          setError("Erro ao excluir.");
          setTimeout(() => setError(null), 3500);
      }
  }, [user, transactions, showConfirmation]);
  
  const handleLoadMore = useCallback(async () => {
    if (!user || loadingMore || !hasMore || !lastTransaction) return;

    setLoadingMore(true);
    try {
        const { transactions: newTransactions, lastVisible } = await getTransactions(user.uid, TRANSACTIONS_PER_PAGE, lastTransaction);
        setTransactions(prev => [...prev, ...newTransactions]);
        setLastTransaction(lastVisible);
        if (newTransactions.length < TRANSACTIONS_PER_PAGE) {
            setHasMore(false);
        }
    } catch (error) {
        console.error("Failed to load more:", error);
        setError("Erro ao carregar mais itens.");
    } finally {
        setLoadingMore(false);
    }
  }, [user, loadingMore, hasMore, lastTransaction]);
  
  const handleDismissAnswer = useCallback(() => {
    setQueryAnswer(null);
  }, []);
  
  const scrollToStatement = () => {
      const statementSection = document.getElementById('statement-section');
      if (statementSection) {
          statementSection.scrollIntoView({ behavior: 'smooth' });
      }
  };

  // --- EFFECT HOOKS ---
  useEffect(() => {
    if (user) {
        const fetchInitialTransactions = async () => {
            setInitialLoading(true);
            setHasMore(true);
            try {
                const { transactions: userTransactions, lastVisible } = await getTransactions(user.uid, TRANSACTIONS_PER_PAGE);
                setTransactions(userTransactions);
                setLastTransaction(lastVisible);
                if (userTransactions.length < TRANSACTIONS_PER_PAGE) {
                    setHasMore(false);
                }
            } catch (error) {
                console.error("Failed to fetch transactions:", error);
                setError("Erro ao carregar dados.");
            } finally {
                setInitialLoading(false);
            }
        };
        fetchInitialTransactions();
    } else {
        setInitialLoading(false);
    }
  }, [user]);

  // --- CONDITIONAL RENDERING ---
  const isLoading = loading || !!pendingInstallment || !!pendingRecurring;

  if (initialLoading) {
      return (
        <div className="flex justify-center items-center min-h-screen">
            <LoaderIcon className="w-12 h-12 animate-spin text-focus-accent" />
        </div>
      );
  }

  return (
    <div className="bg-light-bg font-sans">
      {/* 
        HERO SECTION / DASHBOARD
        This section takes up the full viewport height (min-h-screen).
        It forces the statement list to be "below the fold".
      */}
      <div className="min-h-screen flex flex-col justify-between p-4 relative animate-fade-in">
        
        {/* TOP: Month Selector */}
        <div className="w-full max-w-3xl mx-auto pt-2">
            <MonthSelector 
                currentDate={currentDate} 
                onPrevMonth={() => changeMonth('prev')} 
                onNextMonth={() => changeMonth('next')} 
            />
        </div>

        {/* CENTER: Balance & Interactions */}
        <div className="flex-grow flex flex-col justify-center items-center w-full max-w-3xl mx-auto">
            <BalanceCarousel
                monthlyBalance={monthlyBalance}
                totalBalance={totalBalance}
                formatCurrency={formatCurrency}
                onSignOut={onSignOut}
            />
            
            <div className="w-full max-w-lg mx-auto text-center relative mt-8 z-20">
                <TransactionInput 
                    onProcessInput={handleProcessInput} 
                    onCancel={handleCancelRequest}
                    loading={isLoading} 
                />
                
                {/* All absolute/modal confirmations live here relative to the input area */}
                {confirmation && (
                    <Confirmation 
                        key={confirmation.key} 
                        type={confirmation.type} 
                        message={confirmation.message} 
                    />
                )}
                {pendingInstallment && (
                    <InstallmentConfirmation
                        transaction={pendingInstallment}
                        onConfirm={handleConfirmInstallment}
                        formatCurrency={formatCurrency}
                    />
                )}
                {pendingRecurring && (
                    <RecurringConfirmationModal 
                        onConfirm={handleConfirmRecurring}
                        transactionType={pendingRecurring.type}
                    />
                )}
                {queryAnswer && (
                    <AnswerBubble answer={queryAnswer} onDismiss={handleDismissAnswer} />
                )}
                {error && !isLoading && <p className="text-accent-red mt-2">{error}</p>}
            </div>
        </div>

        {/* BOTTOM: Scroll Indicator */}
        <div className="w-full flex justify-center pb-6">
            <button 
                onClick={scrollToStatement}
                aria-label="Rolar para ver o extrato"
            >
                <ArrowDownIcon className="w-8 h-8 opacity-70" />
            </button>
        </div>
      </div>
      
      {/* 
        BELOW THE FOLD: STATEMENT LIST
        This section appears when the user scrolls down.
      */}
      <main id="statement-section" className="p-4 max-w-3xl mx-auto w-full min-h-screen pb-20">
        <Statement 
            transactions={transactions} 
            currentDate={currentDate} 
            setCurrentDate={setCurrentDate} 
            formatCurrency={formatCurrency}
            onUpdateTransaction={handleUpdateTransaction}
            onDeleteTransaction={handleDeleteTransaction}
            onLoadMore={handleLoadMore}
            hasMore={hasMore}
            loadingMore={loadingMore}
            onMonthChange={changeMonth}
        />
      </main>
    </div>
  );
};

export default FinanceApp;
