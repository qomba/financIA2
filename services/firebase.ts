import { Transaction } from '../types';

// Mock types to maintain compatibility with existing imports
export interface User {
    uid: string;
    email?: string | null;
    displayName?: string | null;
}

const STORAGE_KEY = 'finance_ia_transactions';

// Mock Auth functions
export const auth = {} as any;
export const db = {} as any;

export const onAuthStateChanged = (auth: any, callback: (user: User | null) => void) => {
    // Simulate a successful login immediately with a local guest user
    const guestUser: User = { uid: 'local_guest_user', displayName: 'Visitante' };
    setTimeout(() => callback(guestUser), 500);
    return () => {};
};

export const signInAnonymously = async (auth: any) => {
    return { user: { uid: 'local_guest_user' } };
};

export const signOutUser = async () => {
    console.log("Signed out locally");
};

export const signInWithEmail = async (email: string, password: string) => {
    console.log(`Mock signInWithEmail: ${email}`);
    // In a real implementation this would validate credentials and update auth state
    // Return mock data to satisfy type requirements
    return { user: { uid: 'local_guest_user', email } };
};

export const signUpWithEmail = async (email: string, password: string) => {
    console.log(`Mock signUpWithEmail: ${email}`);
    return { user: { uid: 'local_guest_user', email } };
};

export const signInWithGoogle = async () => {
    console.log(`Mock signInWithGoogle`);
    return { user: { uid: 'local_guest_user', displayName: 'Visitante' } };
};

// Local Storage Transaction functions
const getLocalTransactions = (): Transaction[] => {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
};

const saveLocalTransactions = (transactions: Transaction[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
};

export const addTransaction = async (userId: string, transactionData: Omit<Transaction, 'id'>): Promise<Transaction> => {
    const transactions = getLocalTransactions();
    const newTransaction: Transaction = {
        ...transactionData,
        id: crypto.randomUUID()
    };
    transactions.push(newTransaction);
    saveLocalTransactions(transactions);
    return newTransaction;
};

export const getTransactions = async (userId: string, limitVal: number, lastVisible?: any): Promise<{ transactions: Transaction[], lastVisible: any | null }> => {
    const allTransactions = getLocalTransactions().sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    // Simple pagination mock
    const startIndex = lastVisible ? allTransactions.findIndex(t => t.id === lastVisible.id) + 1 : 0;
    const paginated = allTransactions.slice(startIndex, startIndex + limitVal);
    
    return { 
        transactions: paginated, 
        lastVisible: paginated.length > 0 ? paginated[paginated.length - 1] : null 
    };
};

export const updateTransaction = async (userId: string, transactionId: string, updatedData: Partial<Transaction>) => {
    const transactions = getLocalTransactions();
    const index = transactions.findIndex(t => t.id === transactionId);
    if (index !== -1) {
        transactions[index] = { ...transactions[index], ...updatedData };
        saveLocalTransactions(transactions);
    }
};

export const deleteSingleTransaction = async (userId: string, transactionId: string) => {
    const transactions = getLocalTransactions();
    const filtered = transactions.filter(t => t.id !== transactionId);
    saveLocalTransactions(filtered);
};

export const cancelFutureRecurringTransactions = async (userId: string, recurringId: string, fromDate?: string) => {
    const transactions = getLocalTransactions();
    const effectiveFromDate = fromDate || new Date().toISOString().split('T')[0];
    
    const filtered = transactions.filter(t => {
        if (t.recurringId === recurringId && t.date >= effectiveFromDate) {
            return false;
        }
        return true;
    });
    
    saveLocalTransactions(filtered);
};

// Mock writeBatch for compatibility in FinanceApp
export const writeBatch = (db: any) => {
    const operations: (() => void)[] = [];
    return {
        set: (docRef: any, data: any) => {
            operations.push(() => {
                const transactions = getLocalTransactions();
                transactions.push({ ...data, id: docRef.id });
                saveLocalTransactions(transactions);
            });
        },
        commit: async () => {
            operations.forEach(op => op());
        }
    };
};

// Mock doc and collection for compatibility
export const doc = (collectionRef: any, id?: string) => ({ id: id || crypto.randomUUID() });
export const collection = (db: any, ...paths: string[]) => ({ path: paths.join('/') });