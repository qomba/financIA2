import React from 'react';

interface DeleteConfirmationModalProps {
  transactionDescription: string;
  isRecurring: boolean;
  onConfirm: (scope: 'one' | 'future') => void;
  onCancel: () => void;
}

const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({ 
  transactionDescription, 
  isRecurring, 
  onConfirm, 
  onCancel 
}) => {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-card-bg rounded-xl shadow-lg w-full max-w-sm p-6 text-center">
        <h3 className="text-lg font-bold text-primary-text mb-2">Excluir Transação</h3>
        <p className="text-secondary-text mb-6">
          {isRecurring 
            ? `"${transactionDescription}" é uma transação recorrente. Como você gostaria de excluí-la?`
            : `Tem certeza que deseja excluir "${transactionDescription}"?`}
        </p>
        <div className="flex flex-col gap-3">
          {isRecurring && (
            <>
              <button
                onClick={() => onConfirm('future')}
                className="w-full bg-accent-red text-white font-bold p-3 rounded-lg hover:bg-red-500 transition-colors"
              >
                Excluir esta e as futuras
              </button>
              <button
                onClick={() => onConfirm('one')}
                className="w-full bg-amber-500 text-white font-bold p-3 rounded-lg hover:bg-amber-600 transition-colors"
              >
                Excluir apenas esta
              </button>
            </>
          )}
          {!isRecurring && (
            <button
              onClick={() => onConfirm('one')}
              className="w-full bg-accent-red text-white font-bold p-3 rounded-lg hover:bg-red-500 transition-colors"
            >
              Sim, excluir
            </button>
          )}
          <button
            onClick={onCancel}
            className="w-full bg-gray-200 text-primary-text font-bold p-3 rounded-lg hover:bg-gray-300 transition-colors mt-2"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteConfirmationModal;