
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { Transaction, TransactionType } from "../types";

// Nomes oficiais dos modelos conforme diretrizes de performance
const PRO_MODEL = "gemini-3-pro-preview";
const FLASH_MODEL = "gemini-3-flash-preview";

export interface AIOptions {
  tone: 'professional' | 'casual' | 'media' | 'polite' | 'emoji';
  summary: boolean;
}

export const generateFinancialAdvice = async (
  query: string,
  transactions: Transaction[]
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const summary = transactions.map(t => 
      `${t.date}: ${t.description} (${t.category}) - ${t.type === TransactionType.INCOME ? '+' : '-'}€${t.amount.toFixed(2)}`
    ).join('\n');

    const prompt = `
      Aja como um mentor financeiro e ENGENHEIRO DE SUPORTE TÉCNICO do Finance Flow Pro.
      
      BASE DE CONHECIMENTO TÉCNICA E TUTORIAIS:
      O app possui uma "Wiki do Administrador" em Dados & Configurações com:
      1. VÍDEOS: Existem 4 vídeos tutoriais cobrindo Supabase, Drive, Sincronia de Casal e PWA.
      2. SUPABASE: Necessário URL, Anon Key e ID de Sincronia. O usuário deve criar a tabela 'finance_flow_data' com RLS (Row Level Security) habilitado. Se o erro for 403, avise sobre a Policy do Supabase.
      3. GOOGLE DRIVE: Precisa de API Key e Client ID. Importante adicionar a URL do app em "JavaScript Origins" no Google Console.
      
      DADOS FINANCEIROS DO USUÁRIO:
      ${summary}
      
      Pergunta do usuário: "${query}"
      
      INSTRUÇÕES DE RESPOSTA:
      - Se a pergunta for técnica: Explique o erro, dê a solução e mencione que existe um VÍDEO TUTORIAL e o SCRIPT SQL na aba de Configurações.
      - Se for financeira: Analise os dados e dê conselhos práticos.
      - Use Markdown, emojis e um tom encorajador mas profissional.
    `;

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: FLASH_MODEL,
      contents: prompt,
    });

    return response.text || "Não consegui analisar no momento.";
  } catch (error) {
    console.error("AI Error:", error);
    return "Erro na conexão com a IA. Verifique se a API_KEY foi configurada corretamente.";
  }
};

export const generateBusinessReport = async (
  periodA: string,
  dataA: any,
  periodB: string | null,
  dataB: any | null,
  userName: string,
  options?: AIOptions
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Definição do Tom de Voz
    let toneInstruction = "Use um tom profissional e encorajador.";
    if (options?.tone === 'casual') toneInstruction = "Use um tom casual, amigável e direto.";
    else if (options?.tone === 'media') toneInstruction = "Use uma linguagem jornalística, estilo manchete de mídia financeira.";
    else if (options?.tone === 'polite') toneInstruction = "Seja extremamente educado, formal e gentil.";
    else if (options?.tone === 'emoji') toneInstruction = "Use muitos emojis divertidos para ilustrar cada ponto e seja animado!";

    const prompt = `
      Aja como um Estrategista de Negócios e Mentor Humano. 
      Esta é uma análise EXCLUSIVA para: ${userName}.
      
      ESTILO DE ESCRITA:
      ${toneInstruction}
      ${options?.summary ? "IMPORTANTE: Seja CONCISO. Faça apenas um RESUMO dos pontos principais, sem se alongar." : "Faça uma análise detalhada e profunda."}

      DADOS DO PERÍODO PRINCIPAL (${periodA}):
      - Faturamento: €${dataA.income.toFixed(2)}
      - Gastos: €${dataA.expenses.toFixed(2)}
      - Atendimentos: ${dataA.count} clientes
      - Lucro Líquido: €${dataA.net.toFixed(2)}

      ${dataB ? `DADOS DO PERÍODO DE COMPARAÇÃO (${periodB}):
      - Faturamento Anterior: €${dataB.income.toFixed(2)}
      - Gastos Anteriores: €${dataB.expenses.toFixed(2)}
      - Atendimentos Anteriores: ${dataB.count}
      - Lucro Anterior: €${dataB.net.toFixed(2)}` : ''}

      INSTRUÇÕES GERAIS:
      - Comece com um insight poderoso sobre a saúde financeira.
      - Crie uma TABELA MARKDOWN comparando os períodos (se houver dois).
      - Analise a variação do lucro líquido.
      - Dê 3 conselhos estratégicos para o próximo ciclo.
      ${options?.summary ? "Lembre-se: Mantenha tudo curto e direto ao ponto." : ""}
    `;

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: PRO_MODEL,
      contents: prompt,
    });

    return response.text || "Relatório indisponível no momento.";
  } catch (error) {
    console.error("Report Error:", error);
    return "Erro ao processar o relatório de inteligência.";
  }
};

export const generateSubControlInsight = async (
    kpis: any,
    financialStats: any
): Promise<string> => {
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

        const prompt = `
            Aja como um Diretor de Receita (CRO) analisando o sistema de assinaturas 'SubControl'.
            
            DADOS ATUAIS (DASHBOARD):
            - Clientes Totais: ${kpis.totalCustomers}
            - Assinaturas Ativas: ${kpis.activeSubscriptions}
            - Inadimplência (Vencidos): ${kpis.overdueSubscriptions}
            - MRR (Receita Recorrente Mensal): €${kpis.mrr.toFixed(2)}
            
            PERFORMANCE FINANCEIRA (CAIXA):
            - Mês Atual: €${financialStats.month.total.toFixed(2)}
            - Trimestre: €${financialStats.quarter.total.toFixed(2)}
            - Ano: €${financialStats.year.total.toFixed(2)}

            OBJETIVO:
            Gere um "Ticket de Inteligência" curto e direto (máximo 4 parágrafos curtos) analisando:
            1. A saúde do MRR e se a inadimplência está preocupante.
            2. Uma comparação rápida entre o MRR previsto e o caixa realizado no mês.
            3. Uma ação tática imediata para melhorar os números.

            Use Markdown. Use negrito para números importantes. Seja analítico e profissional.
        `;

        const response: GenerateContentResponse = await ai.models.generateContent({
            model: FLASH_MODEL,
            contents: prompt,
        });

        return response.text || "Análise indisponível.";
    } catch (error) {
        console.error("SubControl AI Error:", error);
        return "Erro ao gerar análise inteligente.";
    }
};

export const generateNotificationMessage = async (
    topic: string,
    type: 'info' | 'warning' | 'success'
): Promise<{ title: string, message: string }> => {
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        let context = "";
        if (type === 'warning') context = "Aviso importante, urgente ou cobrança.";
        if (type === 'success') context = "Boas notícias, confirmação de pagamento ou sucesso.";
        if (type === 'info') context = "Comunicado geral, manutenção ou atualização.";

        const prompt = `
            Você é um assistente de redação profissional para um sistema de gestão.
            
            TAREFA:
            Crie um Título curto e uma Mensagem (máximo 2 frases) baseados no tópico: "${topic}".
            Contexto: ${context}
            
            RETORNE APENAS JSON neste formato, sem markdown:
            { "title": "...", "message": "..." }
        `;

        const response: GenerateContentResponse = await ai.models.generateContent({
            model: FLASH_MODEL,
            contents: prompt,
            config: { responseMimeType: "application/json" }
        });

        const text = response.text || "{}";
        return JSON.parse(text);
    } catch (error) {
        console.error("Notification Gen Error", error);
        return { title: "Erro IA", message: "Não foi possível gerar o texto." };
    }
}