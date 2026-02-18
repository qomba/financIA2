export interface Transaction {
    id: string;
    amount: number;
    description: string;
    type: 'income' | 'expense';
    category?: string;
    superCategory?: string; // e.g., 'Alimentação', 'Lazer', 'Necessidades'
    emoji?: string;
    date: string; // YYYY-MM-DD
    installments?: {
        current: number;
        total: number;
    };
    isRecurring?: boolean;
    recurringId?: string;
}