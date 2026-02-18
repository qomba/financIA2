
import { GoogleGenAI, Type } from "@google/genai";
import type { Transaction } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export type GeminiUnifiedResponse = {
    intent: 'add_transaction' | 'cancel_transaction' | 'ask_query';
    transaction?: Omit<Transaction, 'id' | 'installments' | 'recurringId'> & {
        installmentsTotal: number;
        isRecurring: boolean;
    };
    query?: string;
};

// FIX: Export GeminiTransactionResponse type to be shared across components.
/**
 * This type is used by the frontend to represent a pending transaction from Gemini
 * before it's fully processed (e.g., waiting for user confirmation on installments).
 */
export type GeminiTransactionResponse = {
    intent: 'add' | 'cancel';
    installmentsTotal: number;
    isRecurring: boolean;
    amount: number;
    description: string;
    type: 'income' | 'expense';
    category?: string;
    superCategory?: string;
    emoji?: string;
    date: string;
};

const SUPER_CATEGORIES_LIST = ['Alimentação', 'Moradia', 'Transporte', 'Lazer', 'Trabalho', 'Saúde', 'Necessidades', 'Outros'];

const unifiedSchema = {
    type: Type.OBJECT,
    properties: {
        intent: {
            type: Type.STRING,
            enum: ['add_transaction', 'cancel_transaction', 'ask_query'],
            description: "Determine a intenção do usuário: 'add_transaction' para adicionar um gasto/ganho, 'cancel_transaction' para cancelar/remover uma assinatura recorrente, ou 'ask_query' para fazer uma pergunta."
        },
        transaction: {
            type: Type.OBJECT,
            description: "Obrigatório se a intenção for 'add_transaction' ou 'cancel_transaction'. Contém os detalhes da transação.",
            properties: {
                amount: {
                    type: Type.NUMBER,
                    description: "O valor monetário da transação. Sempre positivo para adições, pode ser 0 para cancelamentos."
                },
                description: {
                    type: Type.STRING,
                    description: "Uma breve descrição da transação ou do serviço a ser cancelado."
                },
                type: {
                    type: Type.STRING,
                    enum: ['income', 'expense'],
                    description: "O tipo de transação: 'income' (ganho) ou 'expense' (gasto)."
                },
                category: { 
                    type: Type.STRING,
                    description: "A categoria específica da transação. Exemplos: 'Supermercado', 'Restaurante', 'Aluguel', 'Conta de Luz', 'Uber', 'Cinema', 'Salário'."
                },
                superCategory: { 
                    type: Type.STRING,
                    description: `A categoria geral que agrupa a categoria específica. Deve ser uma das seguintes: ${SUPER_CATEGORIES_LIST.join(', ')}.`,
                    enum: SUPER_CATEGORIES_LIST
                },
                emoji: { 
                    type: Type.STRING,
                    description: "Um único emoji que representa a transação. Exemplos: 🍔 para fast-food, 🏠 para aluguel, 💰 para salário."
                },
                date: {
                    type: Type.STRING,
                    description: "A data da transação no formato YYYY-MM-DD. A data de referência para 'hoje' é " + new Date().toISOString().split('T')[0]
                },
                installmentsTotal: {
                    type: Type.NUMBER,
                    description: "O número total de parcelas. O padrão é 1 se não for parcelado."
                },
                isRecurring: {
                    type: Type.BOOLEAN,
                    description: "Verdadeiro se for uma transação recorrente/mensal."
                }
            },
            required: ['amount', 'description', 'type', 'date', 'installmentsTotal', 'isRecurring', 'category', 'superCategory', 'emoji']
        },
        query: {
            type: Type.STRING,
            description: "Obrigatório se a intenção for 'ask_query'. Contém a pergunta exata do usuário."
        }
    },
    required: ['intent']
};


export const processNaturalLanguageInput = async (text: string): Promise<GeminiUnifiedResponse> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `Analise o texto e determine a intenção do usuário.
- Se for adicionar uma transação ('add_transaction'), extraia todos os detalhes. **É crucial que você defina uma 'category' (ex: 'Restaurante'), uma 'superCategory' (ex: 'Alimentação') e um 'emoji' (ex: '🍔') que façam sentido.**
- Se o usuário usar termos como "cancelar", "remover", "apagar", "deletar", "parar" seguidos de um nome de serviço (ex: Netflix, Spotify, Academia), a intenção é 'cancel_transaction'. Extraia o nome do serviço em 'description'.
- Se for uma pergunta ('ask_query'), extraia a 'query'.
Texto do usuário: "${text}"`,
            config: {
                responseMimeType: "application/json",
                responseSchema: unifiedSchema,
            },
        });
        
        const jsonText = response.text.trim();
        const parsedData = JSON.parse(jsonText) as GeminiUnifiedResponse;
        
        // --- Validation ---
        if (!parsedData.intent) {
             throw new Error("A intenção do usuário não foi determinada.");
        }

        if (parsedData.intent === 'add_transaction') {
            if (!parsedData.transaction) throw new Error("Dados da transação ausentes para a intenção 'add_transaction'.");
            const t = parsedData.transaction;
             if (typeof t.amount !== 'number' || t.amount <= 0 || !t.description || !t.type || !t.date || !t.category || !t.superCategory || !t.emoji) {
                throw new Error("Dados da transação, incluindo categoria e emoji, estão incompletos.");
            }
        }
        
        if (parsedData.intent === 'cancel_transaction') {
             if (!parsedData.transaction || !parsedData.transaction.description) {
                throw new Error("Descrição ausente para a intenção 'cancel_transaction'.");
            }
        }
        
        if (parsedData.intent === 'ask_query' && !parsedData.query) {
            throw new Error("Pergunta ausente para a intenção 'ask_query'.");
        }

        return parsedData;

    } catch (error) {
        console.error("Erro ao chamar a API Gemini:", error);
        throw new Error("Falha ao processar a entrada com IA.");
    }
};

export const answerFinancialQuery = async (query: string, transactions: Transaction[]): Promise<string> => {
    try {
        if (transactions.length === 0) {
            return "Ainda não tenho dados para analisar. Comece adicionando algumas transações!";
        }

        const transactionsJson = JSON.stringify(transactions.map(t => ({
            valor: t.amount,
            descricao: t.description,
            tipo: t.type === 'income' ? 'ganho' : 'gasto',
            data: t.date,
            categoria: t.superCategory || t.category || 'N/A'
        })));

        const today = new Date().toISOString().split('T')[0];

        const prompt = `Você é um assistente financeiro especialista. Sua tarefa é responder a perguntas sobre as finanças do usuário com base nos dados de transações fornecidos.

**Contexto Importante sobre Categorias:**
As transações são organizadas em super-categorias para agrupar gastos e ganhos. É crucial que você mapeie as palavras do usuário para a super-categoria correta. As super-categorias disponíveis são: ${SUPER_CATEGORIES_LIST.join(', ')}.

**Mapeamento de Palavras-Chave para Super-Categorias:**
*   **Alimentação:** Se o usuário perguntar sobre "comida", "mercado", "restaurante", "ifood", "delivery", "jantar", "almoço", ele está se referindo a esta super-categoria.
*   **Moradia:** Se o usuário perguntar sobre "casa", "aluguel", "condomínio", "contas de luz", "água", "internet", "iptu", ele está se referindo a esta super-categoria.
*   **Transporte:** Se o usuário perguntar sobre "carro", "gasolina", "uber", "99", "ônibus", "metrô", "passagem", ele está se referindo a esta super-categoria.
*   **Lazer:** Se o usuário perguntar sobre "cinema", "show", "bar", "viagem", "hobby", "streaming", "netflix", "spotify", ele está se referindo a esta super-categoria.
*   **Saúde:** Se o usuário perguntar sobre "médico", "farmácia", "remédios", "plano de saúde", "terapia", ele está se referindo a esta super-categoria.
*   **Trabalho:** Se o usuário perguntar sobre "salário", "freela", "bônus", "renda", "ganhos", ele está se referindo a esta super-categoria, geralmente para ganhos.
*   **Necessidades:** Se o usuário perguntar sobre "compras", "roupas", "cuidados pessoais", "educação".
*   **Outros:** Para qualquer outra coisa que não se encaixe nas categorias acima.

**Sua Tarefa:**
1. Analise a pergunta do usuário: "${query}".
2. Entenda a qual(is) super-categoria(s) a pergunta se refere, usando o mapeamento acima. Por exemplo, uma pergunta sobre "gasolina" deve ser respondida analisando a categoria "Transporte".
3. Use **exclusivamente** os dados de transações abaixo para calcular sua resposta. Não invente informações.
4. Responda de forma clara, direta e amigável, sempre informando o valor total calculado.

A data de hoje é ${today}.

Dados das transações (JSON):
${transactionsJson}`;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
        });

        return response.text;
    } catch (error) {
        console.error("Erro ao chamar a API Gemini para consulta financeira:", error);
        throw new Error("Falha ao processar a consulta financeira com IA.");
    }
};
