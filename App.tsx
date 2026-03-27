import React, { useState, useMemo } from 'react';
import { Plus, Trash2, GraduationCap, BarChart3, FileDown, Users, UserPlus, X, Pencil, Check } from 'lucide-react';
import { Student, ClassData } from './types';
import { getClass, calculateIFL, calculateVulnerability } from './utils';
import { KPICard } from './components/KPICard';
import { LevelChart } from './components/LevelChart';
import { SimuladoUpload } from './components/SimuladoUpload';
import { jsPDF } from 'jspdf';

const INITIAL_DATA: Student[] = [
  { id: 1, name: "ALUNO A", words: 70, pseudo: 45, text: 20, isBF: false, isNEE: false, letras: false, silabas: false },
  { id: 2, name: "ALUNO B", words: 40, pseudo: 10, text: 5, isBF: false, isNEE: false, letras: false, silabas: false },
  { id: 3, name: "ALUNO C", words: 5, pseudo: 2, text: 0, isBF: false, isNEE: false, letras: false, silabas: false },
  { id: 4, name: "ALUNO D", words: 70, pseudo: 10, text: 20, isBF: false, isNEE: false, letras: false, silabas: false },
  { id: 5, name: "ALUNO E", words: 0, pseudo: 0, text: 0, isBF: false, isNEE: false, letras: true, silabas: false }
];

export default function App() {
  const [classes, setClasses] = useState<ClassData[]>([{ id: 1, name: "Turma A", students: INITIAL_DATA }]);
  const [activeClassId, setActiveClassId] = useState<number>(1);
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [newClassName, setNewClassName] = useState('');
  const [isEditingClassName, setIsEditingClassName] = useState(false);
  const [editingClassName, setEditingClassName] = useState('');

  const activeClass = classes.find(c => c.id === activeClassId) || classes[0];
  const students = activeClass.students;

  const setStudents = (newStudentsOrUpdater: Student[] | ((prev: Student[]) => Student[])) => {
    setClasses(prevClasses => prevClasses.map(c => {
      if (c.id === activeClassId) {
        const updatedStudents = typeof newStudentsOrUpdater === 'function' 
          ? newStudentsOrUpdater(c.students) 
          : newStudentsOrUpdater;
        return { ...c, students: updatedStudents };
      }
      return c;
    }));
  };

  const [simuladoAtivo, setSimuladoAtivo] = useState<{ texto: string; fileName: string } | null>(null);
  const [isStatsModalOpen, setIsStatsModalOpen] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  // --- Handlers ---
  const handleRenameClass = () => {
    if (!editingClassName.trim()) {
      setIsEditingClassName(false);
      return;
    }
    
    setClasses(prevClasses => prevClasses.map(c => {
      if (c.id === activeClassId) {
        // Atualiza o nome da turma.
        // Como os alunos estão aninhados dentro do objeto da turma (c.students),
        // eles não "somem" da lista e a relação é mantida automaticamente.
        // Se houvesse uma propriedade 'turma' explícita em cada aluno, atualizaríamos aqui:
        const updatedStudents = c.students.map(student => ({
          ...student,
          turma: editingClassName.trim() // Garantindo a consistência caso a propriedade seja usada no futuro
        }));
        
        return { ...c, name: editingClassName.trim(), students: updatedStudents };
      }
      return c;
    }));
    
    setIsEditingClassName(false);
  };

  const handleCreateClass = () => {
    if (!newClassName.trim()) return;
    const newClass: ClassData = {
      id: Date.now(),
      name: newClassName.trim(),
      students: []
    };
    setClasses([...classes, newClass]);
    setActiveClassId(newClass.id);
    setNewClassName('');
    setIsClassModalOpen(false);
  };

  const handleSimuladoLoaded = (text: string, fileName: string) => {
    setSimuladoAtivo({ texto: text, fileName });
  };

  const handleSimuladoRemoved = () => {
    setSimuladoAtivo(null);
  };

  const generatePDFReport = async () => {
    // Verificação de Dados (Safety Check)
    if (!students || students.length === 0) {
      alert('Erro: Não há dados carregados para esta escola.');
      return;
    }

    setIsGeneratingPDF(true);

    try {
      const doc = new jsPDF();
      
      // Carregamento do Simulado: Se não houver simulado, usa texto padrão
      let simuladoContext = "Base padrão de palavras esperadas para leitura: casa, bola, menino, escola, brincar, correr, feliz, gato, cachorro, sol, lua, estrela, árvore, livro, água.";
      
      if (simuladoAtivo && simuladoAtivo.texto) {
        if (simuladoAtivo.texto.length > 0) {
          simuladoContext = simuladoAtivo.texto;
        }
      }

      // Carregamento da Imagem do Brasão para o PDF
      let brasaoImg: HTMLImageElement | null = null;
      let logoImg: HTMLImageElement | null = null;
      try {
        brasaoImg = new Image();
        brasaoImg.src = '/Brasão.png';
        await new Promise((resolve) => {
          if (!brasaoImg) return resolve(null);
          brasaoImg.onload = resolve;
          brasaoImg.onerror = resolve;
        });
      } catch (e) {
        console.warn('Erro ao carregar o brasão para o PDF', e);
      }
      try {
        logoImg = new Image();
        logoImg.src = '/LOGO EMPRESA.png';
        await new Promise((resolve) => {
          if (!logoImg) return resolve(null);
          logoImg.onload = resolve;
          logoImg.onerror = resolve;
        });
      } catch (e) {
        console.warn('Erro ao carregar o logo para o PDF', e);
      }

      for (let i = 0; i < students.length; i++) {
        const student = students[i];
        if (i > 0) doc.addPage();

        // Cabeçalho Oficial
        const rightMargin = 190;
        const leftMargin = 20;
        
        if (brasaoImg && brasaoImg.complete && brasaoImg.naturalWidth > 0) {
          try {
            const ratio = brasaoImg.naturalWidth / brasaoImg.naturalHeight;
            const imgHeight = 18;
            const imgWidth = imgHeight * ratio;
            doc.addImage(brasaoImg, 'PNG', leftMargin, 10, imgWidth, imgHeight);
          } catch (e) {
            console.warn('Aviso: Erro ao adicionar brasão no PDF.', e);
          }
        }

        if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
          try {
            const ratio = logoImg.naturalWidth / logoImg.naturalHeight;
            const imgHeight = 14;
            const imgWidth = imgHeight * ratio;
            doc.addImage(logoImg, 'PNG', rightMargin - imgWidth, 12, imgWidth, imgHeight);
          } catch (e) {
            console.warn('Aviso: Erro ao adicionar logo no PDF.', e);
          }
        }

        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(100, 116, 139);
        doc.text('PREFEITURA MUNICIPAL DE PINDAMONHANGABA', 105, 14, { align: 'center' });
        
        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text('Secretaria Municipal de Educação', 105, 21, { align: 'center' });
        
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(71, 85, 105);
        doc.text('Dashboard de Intervenção Pedagógica — Ciclo Estratégico 2025', 105, 27, { align: 'center' });

        // Título do Relatório
        doc.setFontSize(16);
        doc.setTextColor(30, 58, 138); // text-blue-900
        doc.text('Relatório Pedagógico Individual', 105, 40, { align: 'center' });
        
        doc.setFontSize(10);
        doc.setTextColor(100, 116, 139); // text-slate-500
        doc.text('Monitoramento de Fluência - PIPA 2025', 105, 47, { align: 'center' });

        // Dados do Aluno
        doc.setFontSize(12);
        doc.setTextColor(15, 23, 42); // text-slate-900
        doc.setFont('helvetica', 'bold');
        doc.text(`Aluno(a): ${student.name || 'Não identificado'}`, 20, 65);
        
        doc.setFont('helvetica', 'normal');
        doc.text(`Palavras lidas: ${student.words}`, 20, 75);
        doc.text(`Pseudopalavras: ${student.pseudo}`, 20, 85);
        doc.text(`Texto: ${student.text}`, 20, 95);
        
        doc.text(`Bolsa Família: ${student.isBF ? 'Sim' : 'Não'}`, 120, 75);
        doc.text(`Necessidades Especiais: ${student.isNEE ? 'Sim' : 'Não'}`, 120, 85);
        
        // Classificação
        const classification = getClass(student);
        doc.setFont('helvetica', 'bold');
        doc.text(`Classificação Atual: ${classification.label}`, 20, 115);
        doc.setFont('helvetica', 'normal');

        // Rodapé com o status do simulado
        doc.setFontSize(9);
        doc.setTextColor(148, 163, 184); // text-slate-400
        doc.text(`Contexto de Avaliação: ${simuladoAtivo ? simuladoAtivo.fileName : 'Base Padrão do Sistema'}`, 20, 280);
        doc.text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}`, 20, 285);
      }

      doc.save('relatorios-pedagogicos-individuais.pdf');
    } catch (err) {
      // Tratamento de Erros
      console.error('Erro ao gerar relatório PDF:', err);
      alert('Ocorreu um erro ao gerar o relatório. Verifique o console para mais detalhes.');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const stats = useMemo(() => {
    if (students.length === 0) return null;
    let successCount = 0;
    let criticalCount = 0;
    let levelCounts = {
      "Nível 1": 0, "Nível 2": 0, "Nível 3": 0, "Nível 4": 0,
      "Leitor Iniciante": 0, "Leitor Fluente": 0
    };

    students.forEach(s => {
      const level = getClass(s).label;
      levelCounts[level as keyof typeof levelCounts] = (levelCounts[level as keyof typeof levelCounts] || 0) + 1;
      if (level === "Leitor Fluente" || level === "Leitor Iniciante") successCount++;
      if (level === "Nível 1" || level === "Nível 2") criticalCount++;
    });

    const total = students.length;
    const successPct = Math.round((successCount / total) * 100);
    const criticalPct = Math.round((criticalCount / total) * 100);

    let diagnosis = "Turma com desempenho equilibrado. Continue o trabalho de acompanhamento.";
    if (criticalPct > 50) {
      diagnosis = "Atenção: Esta turma necessita de reforço intensivo em decodificação silábica e leitura de palavras simples.";
    } else if (successPct > 50) {
      diagnosis = "Excelente: A maioria da turma apresenta boa fluência. Focar em compreensão leitora e vocabulário.";
    } else if (levelCounts["Nível 3"] + levelCounts["Nível 4"] > total * 0.4) {
       diagnosis = "Atenção: Grande parte da turma está em transição. Focar em leitura de pequenos textos e precisão.";
    }

    return { total, successPct, criticalPct, diagnosis, levelCounts };
  }, [students]);

  const addStudent = () => {
    const newStudent: Student = {
      id: Date.now(),
      name: "",
      words: 0,
      pseudo: 0,
      text: 0,
      isBF: false,
      isNEE: false,
      letras: false,
      silabas: false
    };
    setStudents([...students, newStudent]);
  };

  const removeStudent = (id: number) => {
    setStudents(students.filter(s => s.id !== id));
  };

  const updateStudent = (id: number, field: keyof Student, value: any) => {
    setStudents(students.map(s => {
      if (s.id === id) {
        return { ...s, [field]: value };
      }
      return s;
    }));
  };

  // --- Derived State ---
  const iflValue = useMemo(() => calculateIFL(students), [students]);
  const vulnerability = useMemo(() => calculateVulnerability(students), [students]);
  
  // Lists for alerts based on specific criteria
  const supportList = useMemo(() => students.filter(s => s.words <= 8), [students]);
  const criticalList = useMemo(() => students.filter(s => s.isBF && s.isNEE), [students]);

  return (
    <div className="min-h-screen bg-gray-50 text-slate-800 font-sans">
      {/* Header */}
      <header className="w-full bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 h-24 flex items-center justify-between">
          <div className="flex items-center w-32">
            <img alt="Prefeitura Municipal de Pindamonhangaba" src="/Brasão.png" style={{ height: '85px', width: 'auto', objectFit: 'contain' }} />
          </div>
          <div className="flex flex-col justify-center flex-1 px-4 text-left">
            <div className="inline-flex flex-col items-start">
              <p style={{ fontFamily: 'sans-serif', fontSize: '14px', color: 'rgb(100, 116, 139)', letterSpacing: '1px', margin: '0px', fontWeight: 600 }}>PREFEITURA MUNICIPAL DE PINDAMONHANGABA</p>
              <h1 style={{ fontFamily: 'sans-serif', fontSize: '28px', fontWeight: 'bold', color: 'rgb(30, 41, 59)', margin: '0px', lineHeight: 1.2 }}>Secretaria Municipal de Educação</h1>
              <p style={{ fontFamily: 'sans-serif', fontSize: '16px', color: 'rgb(71, 85, 105)', margin: '4px 0px 0px' }}>Dashboard de Intervenção Pedagógica — Ciclo Estratégico 2025</p>
            </div>
          </div>
          <div className="flex items-center justify-end w-32">
            <img alt="Logo PIPA/HCC" src="/LOGO EMPRESA.png" style={{ height: '55px', width: 'auto', objectFit: 'contain' }} />
          </div>
        </div>
      </header>

      <div className="w-full mx-auto p-4 md:p-8 space-y-8">
        
        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <KPICard 
            title="IFL ATUAL" 
            value={iflValue} 
            valueColor="text-blue-600"
            borderTopColor="border-blue-500" 
          />
          <KPICard 
            title="PARTICIPAÇÃO" 
            value="100%" 
            valueColor="text-emerald-500"
            borderTopColor="border-green-500" 
          />
          <KPICard 
            title="VULNERABILIDADE" 
            value={vulnerability.text} 
            valueColor={`text-lg md:text-xl uppercase ${vulnerability.color}`}
            borderTopColor="border-orange-500"
          />
        </div>

        {/* Simulado Upload */}
        <div className="space-y-2">
          <SimuladoUpload 
            onSimuladoLoaded={handleSimuladoLoaded}
            onSimuladoRemoved={handleSimuladoRemoved}
            activeFileName={simuladoAtivo?.fileName || null}
          />
          {simuladoAtivo && (
            <p className="text-sm text-emerald-600 font-medium text-center bg-emerald-50 py-2 rounded-lg border border-emerald-100">
              Simulado de Referência Carregado: 2º Simulado PIPA
            </p>
          )}
        </div>

        {/* Main Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left: Table (8 cols) */}
          <div className="lg:col-span-8 bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col">
            <div className="flex justify-between items-start mb-6">
              <div className="flex flex-col gap-3">
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-blue-600" />
                  Dados da Turma
                </h2>
                <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm w-fit">
                  <label htmlFor="classSelector" className="text-sm font-semibold text-slate-700 whitespace-nowrap">Turma Ativa:</label>
                  {isEditingClassName ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editingClassName}
                        onChange={(e) => setEditingClassName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleRenameClass();
                          if (e.key === 'Escape') setIsEditingClassName(false);
                        }}
                        autoFocus
                        className="border border-blue-300 rounded px-2 py-1 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 w-32"
                      />
                      <button onClick={handleRenameClass} className="text-emerald-600 hover:bg-emerald-50 p-1 rounded transition-colors">
                        <Check className="w-4 h-4" />
                      </button>
                      <button onClick={() => setIsEditingClassName(false)} className="text-red-500 hover:bg-red-50 p-1 rounded transition-colors">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span 
                        onClick={() => {
                          setEditingClassName(activeClass.name);
                          setIsEditingClassName(true);
                        }}
                        className="text-slate-800 text-sm font-medium cursor-pointer hover:text-blue-600 transition-colors"
                        title="Clique para editar"
                      >
                        {activeClass.name}
                      </span>
                      <button 
                        onClick={() => {
                          setEditingClassName(activeClass.name);
                          setIsEditingClassName(true);
                        }}
                        className="text-slate-400 hover:text-blue-600 transition-colors p-1"
                        title="Editar nome da turma"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      
                      <div className="w-px h-4 bg-slate-200 mx-1"></div>
                      
                      <select 
                        id="classSelector"
                        value={activeClassId}
                        onChange={(e) => setActiveClassId(Number(e.target.value))}
                        className="bg-transparent border-none text-slate-500 text-xs focus:ring-0 cursor-pointer outline-none hover:text-slate-800 transition-colors"
                        title="Trocar de turma"
                      >
                        {classes.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex gap-3 mt-1">
                <button 
                  onClick={generatePDFReport}
                  disabled={isGeneratingPDF || students.length === 0}
                  className="bg-slate-800 hover:bg-slate-900 disabled:bg-slate-400 text-white px-4 py-1.5 rounded-full font-semibold text-sm flex items-center gap-2 transition-colors shadow-sm"
                >
                  {isGeneratingPDF ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <FileDown className="w-4 h-4" />
                  )}
                  Relatório PDF
                </button>
                <button 
                  onClick={() => setIsStatsModalOpen(true)}
                  disabled={students.length === 0}
                  className="bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white px-4 py-1.5 rounded-full font-semibold text-sm flex items-center gap-2 transition-colors shadow-sm"
                >
                  <BarChart3 className="w-4 h-4" />
                  Estatísticas da Turma
                </button>
                <div className="flex items-center gap-2 border-l border-gray-200 pl-3 ml-1">
                  <button 
                    onClick={() => setIsClassModalOpen(true)}
                    className="border-2 border-blue-600 text-blue-600 hover:bg-blue-50 px-4 py-1.5 rounded-full font-semibold text-sm flex items-center gap-2 transition-colors shadow-sm"
                  >
                    <Users className="w-4 h-4" />
                    Turma
                  </button>
                  <button 
                    onClick={addStudent}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded-full font-semibold text-sm flex items-center gap-2 transition-colors shadow-sm"
                  >
                    <UserPlus className="w-4 h-4" />
                    Aluno
                  </button>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto flex-grow">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-gray-600 text-sm uppercase tracking-wide">
                    <th className="p-3 font-semibold rounded-tl-lg">Nome</th>
                    <th className="p-3 font-semibold text-center w-20">Palavras</th>
                    <th className="p-3 font-semibold text-center w-20">Pseudo</th>
                    <th className="p-3 font-semibold text-center w-20">Texto</th>
                    <th className="p-3 font-semibold text-center w-24">Marcadores</th>
                    <th className="p-3 font-semibold text-center w-24">BF/NEE</th>
                    <th className="p-3 font-semibold w-40">Classificação</th>
                    <th className="p-3 font-semibold w-10 rounded-tr-lg"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {students.map((student) => {
                    const classification = getClass(student);
                    return (
                      <tr key={student.id} className="hover:bg-blue-50/30 transition-colors group">
                        <td className="p-2">
                          <input 
                            type="text" 
                            className="w-full border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm uppercase font-semibold text-gray-700"
                            value={student.name}
                            placeholder="NOME"
                            onChange={(e) => updateStudent(student.id, 'name', e.target.value)}
                          />
                        </td>
                        <td className="p-2">
                          <input 
                            type="number" 
                            className="w-full text-center border border-gray-200 rounded px-1 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm"
                            value={student.words}
                            min={0}
                            onChange={(e) => updateStudent(student.id, 'words', Number(e.target.value))}
                          />
                        </td>
                        <td className="p-2">
                          <input 
                            type="number" 
                            className="w-full text-center border border-gray-200 rounded px-1 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm"
                            value={student.pseudo}
                            min={0}
                            onChange={(e) => updateStudent(student.id, 'pseudo', Number(e.target.value))}
                          />
                        </td>
                        <td className="p-2">
                          <input 
                            type="number" 
                            className="w-full text-center border border-gray-200 rounded px-1 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm"
                            value={student.text}
                            min={0}
                            onChange={(e) => updateStudent(student.id, 'text', Number(e.target.value))}
                          />
                        </td>
                        <td className="p-2 text-center">
                          <div className="flex flex-col gap-1 items-start justify-center ml-2">
                            <label className="flex items-center gap-2 text-xs font-medium text-gray-600 cursor-pointer select-none">
                              <input 
                                type="checkbox"
                                className="rounded text-blue-600 focus:ring-blue-500 border-gray-300 scale-90"
                                checked={student.letras || false}
                                onChange={(e) => updateStudent(student.id, 'letras', e.target.checked)}
                              />
                              Letras
                            </label>
                            <label className="flex items-center gap-2 text-xs font-medium text-gray-600 cursor-pointer select-none">
                              <input 
                                type="checkbox"
                                className="rounded text-blue-600 focus:ring-blue-500 border-gray-300 scale-90"
                                checked={student.silabas || false}
                                onChange={(e) => updateStudent(student.id, 'silabas', e.target.checked)}
                              />
                              Sílabas
                            </label>
                          </div>
                        </td>
                        <td className="p-2 text-center">
                          <div className="flex flex-col gap-1 items-start justify-center ml-2">
                            <label className="flex items-center gap-2 text-xs font-medium text-gray-600 cursor-pointer select-none">
                              <input 
                                type="checkbox"
                                className="rounded text-blue-600 focus:ring-blue-500 border-gray-300 scale-90"
                                checked={student.isBF}
                                onChange={(e) => updateStudent(student.id, 'isBF', e.target.checked)}
                              />
                              BF
                            </label>
                            <label className="flex items-center gap-2 text-xs font-medium text-gray-600 cursor-pointer select-none">
                              <input 
                                type="checkbox"
                                className="rounded text-blue-600 focus:ring-blue-500 border-gray-300 scale-90"
                                checked={student.isNEE}
                                onChange={(e) => updateStudent(student.id, 'isNEE', e.target.checked)}
                              />
                              NEE
                            </label>
                          </div>
                        </td>
                        <td className="p-2">
                          <div className="flex flex-col">
                            <span className={`text-sm font-bold ${classification.color} block flex items-center gap-1`}>
                              {classification.label}
                              {student.aiLabel && (
                                <Sparkles className="w-3 h-3 text-purple-500" title="Avaliado por IA" />
                              )}
                            </span>
                            {student.aiFeedback && (
                              <span className="text-xs text-slate-500 mt-1 leading-tight line-clamp-2" title={student.aiFeedback}>
                                {student.aiFeedback}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-2 text-center">
                          <button 
                            onClick={() => removeStudent(student.id)}
                            className="text-gray-300 hover:text-red-500 transition-colors p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {students.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-gray-400">
                        Nenhum aluno cadastrado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Chart (4 cols) */}
          <div className="lg:col-span-4 bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col items-center">
            <h2 className="text-lg font-bold text-slate-800 mb-6 w-full text-center border-b border-gray-100 pb-4">
              Distribuição de Níveis
            </h2>
            <LevelChart students={students} ifl={iflValue} />
          </div>
        </div>

        {/* Footer: Alerts (Based on Image Model) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Support Card */}
          <div className="bg-white rounded-lg shadow-sm border-l-[6px] border-red-500 p-6">
            <h3 className="flex items-center gap-2 text-red-600 font-bold text-lg mb-3">
              <span>🆘</span>
              Apoio Pedagógico (≤ 8 palavras)
            </h3>
            {supportList.length > 0 ? (
              <ul className="list-disc pl-6 space-y-1">
                {supportList.map(s => (
                  <li key={s.id} className="text-sm font-semibold text-gray-700 uppercase">
                    {s.name || "ALUNO SEM NOME"}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-400 italic pl-1">Nenhum aluno identificado.</p>
            )}
          </div>

          {/* Critical Card */}
          <div className="bg-white rounded-lg shadow-sm border-l-[6px] border-purple-600 p-6">
            <h3 className="flex items-center gap-2 text-purple-700 font-bold text-lg mb-3">
              <span>🚨</span>
              Alerta de Suporte Personalizado
            </h3>
            {criticalList.length > 0 ? (
              <ul className="list-disc pl-6 space-y-1">
                {criticalList.map(s => (
                  <li key={s.id} className="text-sm font-semibold text-gray-700 uppercase">
                    {s.name || "ALUNO SEM NOME"}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-400 italic pl-1">Nenhum aluno identificado.</p>
            )}
          </div>

        </div>

        {/* Footer */}
        <footer className="pt-8 mt-8 border-t border-gray-200">
          <div className="container mx-auto px-6 grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-6 items-center">
            <div className="hidden md:block"></div>
            <div className="text-center">
              <p className="text-xs tracking-wide text-slate-500 leading-relaxed mx-auto">
                <span className="font-bold text-slate-700 whitespace-nowrap">PIPA Voice AI: Tecnologia a serviço da equidade e da redução de desigualdades na alfabetização.</span>
                <span className="block mt-1 font-light text-slate-500">Desenvolvido por HENRIQUE MORAIS © 2026 - vPlus</span>
              </p>
            </div>
            <div className="flex items-center justify-center md:justify-end">
              <img alt="HCC Logo" className="h-10 w-auto opacity-90 hover:opacity-100 transition-opacity drop-shadow-[0_0_6px_rgba(59,130,246,0.3)]" src="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTQwIiBoZWlnaHQ9IjUwIiB2aWV3Qm94PSIwIDAgMTQwIDUwIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjx0ZXh0IHg9IjUwJSIgeT0iNTQlIiBkb21pbmFudC1iYXNlbGluZT0ibWlkZGxlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC13ZWlnaHQ9IjkwMCIgZm9udC1zaXplPSI0MCIgZmlsbD0iIzBmMTcyYSIgbGV0dGVyLXNwYWNpbmc9Ii0yIj5oY2M8L3RleHQ+PHJlY3QgeD0iNSIgeT0iMjYiIHdpZHRoPSIxMzAiIGhlaWdodD0iNCIgZmlsbD0iIzNiODJmNiIgb3BhY2l0eT0iMC44IiAvPjwvc3ZnPg==" />
            </div>
          </div>
        </footer>

      </div>

      {/* Class Modal */}
      {isClassModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-slate-800">Nova Turma</h3>
              <button 
                onClick={() => setIsClassModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label htmlFor="className" className="block text-sm font-medium text-gray-700 mb-1">
                  Nome da Turma
                </label>
                <input
                  id="className"
                  type="text"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder="Ex: 2º Ano A"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleCreateClass();
                    }
                  }}
                />
              </div>
              
              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => setIsClassModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleCreateClass}
                  disabled={!newClassName.trim()}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-lg transition-colors"
                >
                  Criar Turma
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stats Modal */}
      {isStatsModalOpen && stats && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col">
            <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-purple-600" />
                Estatísticas da Turma
              </h2>
              <button onClick={() => setIsStatsModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 flex flex-col gap-6">
              {/* Cards */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 flex flex-col justify-center items-center text-center">
                  <p className="text-sm text-slate-500 font-medium mb-1">Total de Alunos</p>
                  <p className="text-3xl font-bold text-slate-800">{stats.total}</p>
                </div>
                <div className="bg-emerald-50 p-4 rounded-lg border border-emerald-100 flex flex-col justify-center items-center text-center">
                  <p className="text-sm text-emerald-600 font-medium mb-1">Sucesso (Fluente/Iniciante)</p>
                  <p className="text-3xl font-bold text-emerald-700">{stats.successPct}%</p>
                </div>
                <div className="bg-red-50 p-4 rounded-lg border border-red-100 flex flex-col justify-center items-center text-center">
                  <p className="text-sm text-red-600 font-medium mb-1">Crítico (Nível 1 e 2)</p>
                  <p className="text-3xl font-bold text-red-700">{stats.criticalPct}%</p>
                </div>
              </div>

              {/* Progress Bar */}
              <div>
                <h3 className="text-sm font-semibold text-slate-700 mb-3">Distribuição de Níveis</h3>
                <div className="h-4 w-full bg-slate-100 rounded-full overflow-hidden flex">
                  <div style={{ width: `${(stats.levelCounts['Nível 1'] / stats.total) * 100}%` }} className="bg-red-500 transition-all duration-500" title={`Nível 1: ${stats.levelCounts['Nível 1']}`}></div>
                  <div style={{ width: `${(stats.levelCounts['Nível 2'] / stats.total) * 100}%` }} className="bg-orange-500 transition-all duration-500" title={`Nível 2: ${stats.levelCounts['Nível 2']}`}></div>
                  <div style={{ width: `${(stats.levelCounts['Nível 3'] / stats.total) * 100}%` }} className="bg-yellow-500 transition-all duration-500" title={`Nível 3: ${stats.levelCounts['Nível 3']}`}></div>
                  <div style={{ width: `${(stats.levelCounts['Nível 4'] / stats.total) * 100}%` }} className="bg-blue-400 transition-all duration-500" title={`Nível 4: ${stats.levelCounts['Nível 4']}`}></div>
                  <div style={{ width: `${(stats.levelCounts['Leitor Iniciante'] / stats.total) * 100}%` }} className="bg-emerald-400 transition-all duration-500" title={`Iniciante: ${stats.levelCounts['Leitor Iniciante']}`}></div>
                  <div style={{ width: `${(stats.levelCounts['Leitor Fluente'] / stats.total) * 100}%` }} className="bg-emerald-600 transition-all duration-500" title={`Fluente: ${stats.levelCounts['Leitor Fluente']}`}></div>
                </div>
                <div className="flex justify-between text-xs text-slate-500 mt-3 flex-wrap gap-2">
                  <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500"></div> N1 ({stats.levelCounts['Nível 1']})</span>
                  <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-orange-500"></div> N2 ({stats.levelCounts['Nível 2']})</span>
                  <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-yellow-500"></div> N3 ({stats.levelCounts['Nível 3']})</span>
                  <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-blue-400"></div> N4 ({stats.levelCounts['Nível 4']})</span>
                  <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-400"></div> Iniciante ({stats.levelCounts['Leitor Iniciante']})</span>
                  <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-600"></div> Fluente ({stats.levelCounts['Leitor Fluente']})</span>
                </div>
              </div>

              {/* Diagnosis */}
              <div className="bg-purple-50 p-4 rounded-lg border border-purple-100">
                <h3 className="text-sm font-semibold text-purple-800 mb-1">Diagnóstico Sugerido</h3>
                <p className="text-purple-900 text-sm">{stats.diagnosis}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}