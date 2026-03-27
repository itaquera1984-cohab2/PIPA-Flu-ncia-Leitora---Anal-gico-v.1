import { GoogleGenAI, Type } from "@google/genai";
import { Student } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface AIEvaluationResult {
  id: number;
  label: string;
  weight: number;
  feedback: string;
}

export async function evaluateStudentsWithAI(students: Student[], simuladoText: string | null): Promise<AIEvaluationResult[]> {
  const defaultBase = "Base padrão de palavras esperadas para leitura: casa, bola, menino, escola, brincar, correr, feliz, gato, cachorro, sol, lua, estrela, árvore, livro, água.";
  const context = simuladoText || defaultBase;

  const prompt = `
  Você é a IA PIPA Voice, especialista em avaliação educacional de fluência leitora.
  
  Aqui está o gabarito/texto do simulado aplicado aos alunos:
  """
  ${context}
  """

  Diretrizes de Extração de Gabarito (se presentes no texto acima):
  - Palavras (ex: Bicicleta, Macarrão)
  - Pseudopalavras (ex: Riba, Julo)
  - Texto (ex: Aventura na Floresta Encantada)

  E aqui estão os dados de desempenho (transcrição/contagem) dos alunos:
  ${JSON.stringify(students, null, 2)}

  Mapeamento de Níveis - Classifique automaticamente comparando o desempenho com o gabarito:
  - "Nível 1", "Nível 2" ou "Nível 3": Se ler apenas algumas palavras isoladas da lista de palavras ou não conseguir ler.
  - "Nível 4": Transição entre palavras e texto.
  - "Leitor Iniciante" ou "Leitor Fluente": Baseado na precisão e tempo de leitura do texto principal (ex: 'Aventura na Floresta Encantada').

  Para cada aluno, forneça:
  1. id
  2. label (Nível 1, Nível 2, Nível 3, Nível 4, Leitor Iniciante, Leitor Fluente)
  3. weight (0, 2, 4, 6, 8, 10 respectivamente)
  4. feedback (1 frase justificando a classificação baseada nas regras acima e no contexto do simulado)
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3.1-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.NUMBER, description: "ID do aluno" },
            label: { type: Type.STRING, description: "Nível de classificação" },
            weight: { type: Type.NUMBER, description: "Peso numérico da classificação" },
            feedback: { type: Type.STRING, description: "Breve feedback justificando a nota" }
          },
          required: ["id", "label", "weight", "feedback"]
        }
      }
    }
  });

  const jsonStr = response.text?.trim();
  if (!jsonStr) throw new Error("Nenhuma resposta da IA");
  
  return JSON.parse(jsonStr);
}
