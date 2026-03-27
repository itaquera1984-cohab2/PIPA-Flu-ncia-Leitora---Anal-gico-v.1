export interface ClassData {
  id: number;
  name: string;
  students: Student[];
}

export interface Student {
  id: number;
  name: string;
  words: number;
  pseudo: number;
  text: number;
  isBF: boolean;
  isNEE: boolean;
  letras?: boolean;
  silabas?: boolean;
  aiLabel?: ClassificationType;
  aiWeight?: number;
  aiFeedback?: string;
}

export type ClassificationType = 
  | "Nível 1"
  | "Nível 2"
  | "Nível 3"
  | "Nível 4"
  | "Leitor Iniciante"
  | "Leitor Fluente";

export interface ClassificationResult {
  label: ClassificationType;
  weight: number;
  color: string;
  hex: string;
}

export interface ChartData {
  name: string;
  value: number;
  color: string;
}