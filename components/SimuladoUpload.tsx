import React, { useState, useRef } from 'react';
import { Upload, FileText, X, AlertCircle, CheckCircle2, Type } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';

// Set worker path to CDN to avoid Vite build issues with web workers
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

interface SimuladoUploadProps {
  onSimuladoLoaded: (text: string, fileName: string) => void;
  onSimuladoRemoved: () => void;
  activeFileName: string | null;
}

export function SimuladoUpload({ onSimuladoLoaded, onSimuladoRemoved, activeFileName }: SimuladoUploadProps) {
  const [activeTab, setActiveTab] = useState<'upload' | 'manual'>('upload');
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Manual Entry State
  const [manualPalavras, setManualPalavras] = useState('');
  const [manualPseudo, setManualPseudo] = useState('');
  const [manualTexto, setManualTexto] = useState('');
  const [manualSuccess, setManualSuccess] = useState(false);

  const extractTextFromPDF = async (file: File) => {
    setIsLoading(true);
    setError(null);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      
      let fullText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map((item: any) => item.str).join(' ');
        fullText += pageText + '\n';
      }
      
      onSimuladoLoaded(fullText, file.name);
    } catch (err) {
      console.error('Error extracting PDF text:', err);
      setError('Erro ao ler o arquivo PDF. Certifique-se de que é um PDF válido.');
    } finally {
      setIsLoading(false);
    }
  };

  const extractTextFromWord = async (file: File) => {
    setIsLoading(true);
    setError(null);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      onSimuladoLoaded(result.value, file.name);
    } catch (err) {
      console.error('Error extracting Word text:', err);
      setError('Erro ao ler o arquivo Word. Certifique-se de que é um arquivo .docx válido.');
    } finally {
      setIsLoading(false);
    }
  };

  const processFile = (file: File) => {
    if (file.type === 'application/pdf') {
      extractTextFromPDF(file);
    } else if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || file.name.endsWith('.docx')) {
      extractTextFromWord(file);
    } else {
      setError('Por favor, selecione um arquivo PDF ou Word (.docx).');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleManualSubmit = () => {
    if (!manualPalavras.trim() && !manualPseudo.trim() && !manualTexto.trim()) {
      setError('Preencha pelo menos um dos campos.');
      return;
    }
    setError(null);
    
    const combinedText = `
Palavras:
${manualPalavras}

Pseudopalavras:
${manualPseudo}

Texto:
${manualTexto}
    `.trim();

    onSimuladoLoaded(combinedText, 'Inserção Manual');
    setManualSuccess(true);
    
    // Reset success message after 3 seconds
    setTimeout(() => {
      setManualSuccess(false);
    }, 3000);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <FileText className="w-5 h-5 text-blue-600" />
          Configuração do Simulado
        </h2>
      </div>

      {activeFileName ? (
        <div className="flex items-center justify-between bg-blue-50 border border-blue-100 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <div className="bg-blue-100 p-2 rounded-full">
              <FileText className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-800">Simulado Ativo:</p>
              <p className="text-sm text-blue-600 font-medium">{activeFileName}</p>
            </div>
          </div>
          <button
            onClick={() => {
              onSimuladoRemoved();
              setManualSuccess(false);
            }}
            className="flex items-center gap-1 text-sm font-medium text-red-500 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-md transition-colors"
          >
            <X className="w-4 h-4" />
            Remover
          </button>
        </div>
      ) : (
        <div>
          {/* Tabs */}
          <div className="flex border-b border-gray-200 mb-6">
            <button
              onClick={() => setActiveTab('upload')}
              className={`pb-3 px-4 text-sm font-medium transition-colors relative ${
                activeTab === 'upload' 
                  ? 'text-blue-600 border-b-2 border-blue-600' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <Upload className="w-4 h-4" />
                Upload de Arquivo
              </div>
            </button>
            <button
              onClick={() => setActiveTab('manual')}
              className={`pb-3 px-4 text-sm font-medium transition-colors relative ${
                activeTab === 'manual' 
                  ? 'text-blue-600 border-b-2 border-blue-600' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <Type className="w-4 h-4" />
                Inserção Manual
              </div>
            </button>
          </div>

          {activeTab === 'upload' ? (
            <div>
              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
                  isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".pdf,.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="hidden"
                />
                
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center">
                    <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-3"></div>
                    <p className="text-sm font-medium text-slate-600">Lendo arquivo...</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center">
                    <div className="bg-blue-50 p-3 rounded-full mb-3">
                      <Upload className="w-6 h-6 text-blue-500" />
                    </div>
                    <p className="text-sm font-medium text-slate-700 mb-1">
                      Clique para fazer upload ou arraste o arquivo
                    </p>
                    <p className="text-xs text-slate-500">Arquivos PDF ou Word (.docx)</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Palavras</label>
                  <textarea
                    value={manualPalavras}
                    onChange={(e) => setManualPalavras(e.target.value)}
                    placeholder="Cole aqui a lista de palavras..."
                    className="w-full h-32 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Pseudopalavras</label>
                  <textarea
                    value={manualPseudo}
                    onChange={(e) => setManualPseudo(e.target.value)}
                    placeholder="Cole aqui a lista de pseudopalavras..."
                    className="w-full h-32 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Texto</label>
                <textarea
                  value={manualTexto}
                  onChange={(e) => setManualTexto(e.target.value)}
                  placeholder="Cole aqui o texto do simulado..."
                  className="w-full h-32 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none text-sm"
                />
              </div>
              
              <div className="flex items-center justify-between pt-2">
                {manualSuccess ? (
                  <div className="flex items-center gap-2 text-emerald-600 bg-emerald-50 px-3 py-2 rounded-lg">
                    <CheckCircle2 className="w-5 h-5" />
                    <span className="text-sm font-medium">Leitura realizada com sucesso!</span>
                  </div>
                ) : (
                  <div /> // Empty div for flex spacing
                )}
                <button
                  onClick={handleManualSubmit}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium text-sm transition-colors"
                >
                  Salvar Textos
                </button>
              </div>
            </div>
          )}
          
          {error && (
            <div className="mt-4 flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded-md">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}
          
          <div className="mt-4 text-xs text-slate-500 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <p>
              Se nenhum simulado for enviado, o sistema utilizará uma base padrão de palavras para a aferição.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
