import { Student, ClassificationResult } from './types';

export const getClass = (s: Student): ClassificationResult => {
  // If AI classification is available, use it
  if (s.aiLabel && s.aiWeight !== undefined) {
    let color = 'text-orange-400';
    let hex = '#fb923c';
    
    if (s.aiLabel === "Nível 1") { color = 'text-red-500'; hex = '#ef4444'; }
    else if (s.aiLabel === "Nível 2") { color = 'text-orange-500'; hex = '#f97316'; }
    else if (s.aiLabel === "Nível 3") { color = 'text-amber-500'; hex = '#f59e0b'; }
    else if (s.aiLabel === "Nível 4") { color = 'text-yellow-500'; hex = '#eab308'; }
    else if (s.aiLabel === "Leitor Iniciante") { color = 'text-lime-500'; hex = '#84cc16'; }
    else if (s.aiLabel === "Leitor Fluente") { color = 'text-emerald-500'; hex = '#10b981'; }

    return { label: s.aiLabel, weight: s.aiWeight, color, hex };
  }

  // CAEd Logic
  if (s.silabas) {
    return { label: "Nível 3", weight: 4, color: 'text-amber-500', hex: '#f59e0b' };
  }
  if (s.letras) {
    return { label: "Nível 2", weight: 2, color: 'text-orange-500', hex: '#f97316' };
  }
  if (s.words === 0 && s.pseudo === 0) {
    return { label: "Nível 1", weight: 0, color: 'text-red-500', hex: '#ef4444' };
  }
  if (s.words > 65 && s.pseudo > 40 && s.text >= 15) {
    return { label: "Leitor Fluente", weight: 10, color: 'text-emerald-500', hex: '#10b981' };
  }
  if (s.words > 10) {
    return { label: "Leitor Iniciante", weight: 8, color: 'text-lime-500', hex: '#84cc16' };
  }
  
  // Qualquer outro caso com P > 0 (ou PS > 0)
  return { label: "Nível 4", weight: 6, color: 'text-yellow-500', hex: '#eab308' };
};

export const calculateIFL = (students: Student[]): string => {
  if (students.length === 0) return "0.0";
  
  let totalWeight = 0;
  students.forEach(s => {
    totalWeight += getClass(s).weight;
  });
  
  return (totalWeight / students.length).toFixed(1);
};

export const calculateVulnerability = (students: Student[]) => {
  if (students.length === 0) return { text: "Sem dados", color: "text-gray-400" };

  let vulnCount = 0;
  students.forEach(s => {
    if (s.isBF || s.isNEE) vulnCount++;
  });

  const vulnPerc = (vulnCount / students.length) * 100;
  
  if (vulnPerc > 50) return { text: "ALTA VULNERABILIDADE", color: "text-red-600" };
  if (vulnPerc >= 25) return { text: "MÉDIA VULNERABILIDADE", color: "text-orange-500" };
  return { text: "BAIXA VULNERABILIDADE", color: "text-emerald-500" };
};