import React, { useState } from 'react';
import { signInWithEmail, signUpWithEmail, signInWithGoogle } from '../services/firebase';
import { GoogleIcon } from '../components/Icons';

const LoginPage: React.FC = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const getFriendlyErrorMessage = (errorCode: string) => {
        switch (errorCode) {
            case 'auth/invalid-email':
                return 'O formato do e-mail é inválido.';
            case 'auth/invalid-credential':
            case 'auth/user-not-found':
            case 'auth/wrong-password':
                return 'E-mail ou senha incorretos.';
            case 'auth/email-already-in-use':
                return 'Este e-mail já está em uso. Tente fazer login.';
            case 'auth/weak-password':
                return 'A senha deve ter pelo menos 6 caracteres.';
             case 'auth/popup-closed-by-user':
                return 'O login com Google foi cancelado.';
            default:
                return 'Ocorreu um erro. Tente novamente.';
        }
    };

    const processAuthError = (err: any) => {
        return getFriendlyErrorMessage(err.code);
    };

    const handleAuthAction = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            if (isLogin) {
                await signInWithEmail(email, password);
            } else {
                await signUpWithEmail(email, password);
            }
            // On successful login/signup, onAuthStateChanged in App.tsx will redirect.
        } catch (err: any) {
            setError(processAuthError(err));
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleSignIn = async () => {
        setLoading(true);
        setError(null);
        try {
            await signInWithGoogle();
        } catch (err: any) {
            setError(processAuthError(err));
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-light-bg p-4 animate-fade-in">
            <div className="w-full max-w-sm bg-card-bg p-8 rounded-2xl shadow-lg">
                <h1 className="text-3xl font-bold text-center text-primary-text mb-2">Finanças com IA</h1>
                <p className="text-center text-secondary-text mb-8">{isLogin ? 'Bem-vindo de volta!' : 'Crie sua conta'}</p>
                
                {error && <p className="bg-red-100 text-red-700 text-center p-3 rounded-lg mb-6 text-sm">{error}</p>}

                <form onSubmit={handleAuthAction} className="space-y-6">
                    <div>
                        <label htmlFor="email" className="text-sm font-medium text-secondary-text">E-mail</label>
                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full mt-1 p-3 bg-light-bg border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-focus-accent"
                            required
                            disabled={loading}
                        />
                    </div>
                    <div>
                        <label htmlFor="password"className="text-sm font-medium text-secondary-text">Senha</label>
                        <input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full mt-1 p-3 bg-light-bg border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-focus-accent"
                            required
                            disabled={loading}
                        />
                    </div>
                    <button
                        type="submit"
                        className="w-full bg-accent-green text-white font-bold p-3 rounded-lg hover:bg-emerald-500 transition-colors disabled:bg-gray-400 flex items-center justify-center"
                        disabled={loading}
                    >
                        {loading ? <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : (isLogin ? 'Entrar' : 'Criar Conta')}
                    </button>
                </form>

                <div className="flex items-center my-6">
                    <div className="flex-grow border-t border-gray-300"></div>
                    <span className="mx-4 text-secondary-text text-sm">OU</span>
                    <div className="flex-grow border-t border-gray-300"></div>
                </div>

                <button
                    onClick={handleGoogleSignIn}
                    className="w-full flex items-center justify-center gap-3 bg-white text-primary-text font-semibold p-3 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors disabled:bg-gray-200"
                    disabled={loading}
                >
                    <GoogleIcon className="w-5 h-5" />
                    Entrar com Google
                </button>

                <p className="text-center text-sm text-secondary-text mt-8">
                    {isLogin ? 'Não tem uma conta?' : 'Já tem uma conta?'}
                    <button onClick={() => { setIsLogin(!isLogin); setError(null); }} className="font-bold text-focus-accent hover:underline ml-1">
                        {isLogin ? 'Crie uma agora' : 'Faça login'}
                    </button>
                </p>
            </div>
        </div>
    );
};

export default LoginPage;
