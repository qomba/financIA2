import React, { useState, useEffect } from 'react';
import { Transaction } from '../types';
import { PencilIcon, TrashIcon } from './Icons';
import DeleteConfirmationModal from './DeleteConfirmationModal';

interface TransactionItemProps {
  transaction: Transaction;
  formatCurrency: (value: number) => string;
  isSelected: boolean;
  onSelect: (id: string | null) => void;
  onUpdate: (transaction: Transaction) => void;
  onDelete: (id: string, scope: 'one' | 'future') => void;
}

const SUPER_CATEGORIES = [
    'Alimentação', 'Moradia', 'Transporte', 'Lazer', 'Trabalho', 'Saúde', 'Necessidades', 'Outros'
];

const TransactionItem: React.FC<TransactionItemProps> = ({ transaction, formatCurrency, isSelected, onSelect, onUpdate, onDelete }) => {
  const { type, emoji, description, date, amount, installments, isRecurring } = transaction;
  const isIncome = type === 'income';
  const [isEditing, setIsEditing] = useState(false);
  const [editedTransaction, setEditedTransaction] = useState(transaction);
  const [isExiting, setIsExiting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    if (!isSelected) {
      setIsEditing(false);
      setEditedTransaction(transaction);
    }
  }, [isSelected, transaction]);

  const handleSelect = () => {
    onSelect(isSelected ? null : transaction.id);
  };

  const handleInitiateDelete = (scope: 'one' | 'future') => {
    setIsExiting(true);
    // Wait for animation to finish before calling parent onDelete
    setTimeout(() => {
      onDelete(transaction.id, scope);
      onSelect(null);
      // Component will unmount, no need to setIsExiting(false)
    }, 400);
  };

  const handleDeleteClick = () => {
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = (scope: 'one' | 'future') => {
    setShowDeleteModal(false);
    handleInitiateDelete(scope);
  };

  const handleCancelDelete = () => {
    setShowDeleteModal(false);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editedTransaction.amount <= 0) {
      alert("O valor da transação deve ser maior que zero.");
      return;
    }
    onUpdate(editedTransaction);
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditedTransaction(transaction); // Revert changes
  };
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setEditedTransaction(prev => ({
        ...prev,
        [name]: name === 'amount' ? parseFloat(value) || 0 : value,
    }));
  };

  const formattedDate = new Date(date + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', timeZone: 'UTC' });

  const superCategoryOptions = [...SUPER_CATEGORIES];
  if (editedTransaction.superCategory && !superCategoryOptions.includes(editedTransaction.superCategory)) {
      superCategoryOptions.push(editedTransaction.superCategory);
  }
  superCategoryOptions.sort();

  return (
    <>
      <div className={`bg-card-bg rounded-xl shadow-sm transition-all duration-300 ${isSelected ? 'ring-2 ring-focus-accent' : ''} ${isExiting ? 'animate-fade-out-and-slide-up' : 'animate-slide-in-up'}`}>
        <div className="flex items-center p-4 cursor-pointer" onClick={handleSelect} role="button" aria-expanded={isSelected}>
          <div className="text-3xl mr-4">{emoji || '💸'}</div>
          <div className="flex-grow">
            <p className="font-semibold text-primary-text">{description}</p>
            <p className="text-sm text-secondary-text">
                {formattedDate}
                {installments && `  ·  Parcela ${installments.current}/${installments.total}`}
                {isRecurring && `  ·  Recorrente`}
            </p>
          </div>
          <div className={`font-bold text-lg ${isIncome ? 'text-accent-green' : 'text-accent-red'}`}>
            {isIncome ? '+' : '-'} {formatCurrency(amount)}
          </div>
        </div>

        {isSelected && (
          <div className="p-4 border-t border-gray-200">
            {!isEditing ? (
              <div className="flex justify-between items-center animate-fade-in">
                <div>
                  <p className="text-sm text-secondary-text">
                    <span className="font-semibold">Categoria:</span> {transaction.category || 'Não categorizado'} ({transaction.superCategory || 'Outros'})
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setIsEditing(true)} className="p-2 text-secondary-text hover:text-primary-text transition-colors" aria-label="Editar transação">
                    <PencilIcon className="w-5 h-5" />
                  </button>
                  <button onClick={handleDeleteClick} className="p-2 text-accent-red hover:opacity-75 transition-colors" aria-label="Excluir transação">
                    <TrashIcon className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSave} className="space-y-4 animate-fade-in">
                <div>
                  <label htmlFor={`description-${transaction.id}`} className="text-xs font-bold text-secondary-text">Descrição</label>
                  <input id={`description-${transaction.id}`} type="text" name="description" value={editedTransaction.description} onChange={handleChange} className="w-full mt-1 p-2 bg-light-bg border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-focus-accent" required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor={`amount-${transaction.id}`} className="text-xs font-bold text-secondary-text">Valor (R$)</label>
                    <input id={`amount-${transaction.id}`} type="number" name="amount" value={editedTransaction.amount} onChange={handleChange} className="w-full mt-1 p-2 bg-light-bg border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-focus-accent" required step="0.01" />
                  </div>
                  <div>
                    <label htmlFor={`date-${transaction.id}`} className="text-xs font-bold text-secondary-text">Data</label>
                    <input id={`date-${transaction.id}`} type="date" name="date" value={editedTransaction.date} onChange={handleChange} className="w-full mt-1 p-2 bg-light-bg border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-focus-accent" required />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor={`type-${transaction.id}`} className="text-xs font-bold text-secondary-text">Tipo</label>
                    <select id={`type-${transaction.id}`} name="type" value={editedTransaction.type} onChange={handleChange} className="w-full mt-1 p-2 bg-light-bg border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-focus-accent">
                      <option value="expense">Gasto</option>
                      <option value="income">Ganho</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor={`category-${transaction.id}`} className="text-xs font-bold text-secondary-text">Categoria</label>
                    <input id={`category-${transaction.id}`} type="text" name="category" value={editedTransaction.category || ''} onChange={handleChange} className="w-full mt-1 p-2 bg-light-bg border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-focus-accent" required />
                  </div>
                </div>
                <div>
                  <label htmlFor={`superCategory-${transaction.id}`} className="text-xs font-bold text-secondary-text">Super Categoria</label>
                  <select id={`superCategory-${transaction.id}`} name="superCategory" value={editedTransaction.superCategory || 'Outros'} onChange={handleChange} className="w-full mt-1 p-2 bg-light-bg border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-focus-accent" required>
                      {superCategoryOptions.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={handleCancelEdit} className="px-4 py-2 text-sm font-semibold rounded-full text-primary-text bg-gray-200 hover:bg-gray-300 transition-colors">Cancelar</button>
                  <button type="submit" className="px-4 py-2 text-sm font-semibold rounded-full text-white bg-accent-green hover:bg-emerald-500 transition-colors">Salvar</button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
      {showDeleteModal && (
        <DeleteConfirmationModal
            transactionDescription={transaction.description}
            isRecurring={!!transaction.isRecurring}
            onConfirm={handleConfirmDelete}
            onCancel={handleCancelDelete}
        />
      )}
    </>
  );
};

export default TransactionItem;