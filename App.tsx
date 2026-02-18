
import React, { useEffect, useState } from 'react';
import FinanceApp from './pages/FinanceApp';
import { onAuthStateChanged, User, signOutUser } from './services/firebase';
import { LoaderIcon } from './components/Icons';

const App: React.FC = () => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Agora usando a implementação local do onAuthStateChanged
        const unsubscribe = onAuthStateChanged({}, (currentUser) => {
            setUser(currentUser);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const handleSignOut = async () => {
        try {
            await signOutUser();
            setUser(null);
            // O app reinicia com um novo convidado local se desejar, 
            // ou apenas limpa o estado. Para o usuário, recarregar basta.
            window.location.reload();
        } catch (error) {
            console.error("Erro ao sair:", error);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col justify-center items-center min-h-screen bg-light-bg gap-4 p-6">
                <LoaderIcon className="w-12 h-12 animate-spin text-focus-accent" />
                <p className="text-secondary-text animate-pulse text-center">Iniciando armazenamento local...</p>
            </div>
        );
    }

    return <FinanceApp user={user!} onSignOut={handleSignOut} />;
};

export default App;
