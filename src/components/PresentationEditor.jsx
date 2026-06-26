import React, { useState } from 'react';
import { 
  ArrowLeft, ArrowRight, Save, Upload, FileUp, Sparkles, Plus, Trash2, 
  CheckCircle2, AlertCircle, Edit, ListPlus, ShieldCheck, Eye, RefreshCw
} from 'lucide-react';
import { fileToBase64, parseQuoteWithGemini, generateAIQuotesComparison } from '../utils/gemini';

export default function PresentationEditor({ apiKey, onSave, onCancel, initialData }) {
  const [currentStep, setCurrentStep] = useState(1);
  
  // Passo 1: Informações Gerais
  const [clientName, setClientName] = useState(initialData?.clientName || '');
  const [branch, setBranch] = useState(initialData?.branch || 'Automóvel');
  const [customBranch, setCustomBranch] = useState(''); // Caso escolha 'Outro'

  // Passo 2: Upload e Processamento
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState('');
  
  // Cotações Extraídas
  const [quotes, setQuotes] = useState(initialData?.quotes || []);

  // Passo 4: Explicações da IA
  const [aiAnalysis, setAiAnalysis] = useState(initialData?.aiAnalysis || '');
  const [isGeneratingAnalysis, setIsGeneratingAnalysis] = useState(false);
  const [brokerNotes, setBrokerNotes] = useState(initialData?.customBrokerNotes || '');
  const [selectedTheme, setSelectedTheme] = useState(initialData?.selectedTheme || 'theme-gold');

  // Adicionar cotação vazia manualmente
  const handleAddManualQuote = () => {
    const newQuoteId = 'manual_' + Date.now();
    const newQuote = {
      id: newQuoteId,
      insurerName: `Seguradora ${quotes.length + 1}`,
      proposalNumber: 'Rascunho',
      totalPremium: 0,
      paymentOptions: 'À vista ou parcelado',
      deductibleType: 'Normal',
      coverages: [
        { name: 'Incêndio / Roubo / Colisão', limit: '100% FIPE', deductible: 'Normal' },
        { name: 'Danos Materiais (Terceiros)', limit: 'R$ 50.000,00', deductible: 'Não aplicável' },
        { name: 'Danos Corporais (Terceiros)', limit: 'R$ 50.000,00', deductible: 'Não aplicável' },
        { name: 'Assistência 24h', limit: 'Completa', deductible: 'Isenta' }
      ],
      exclusions: ['Sem cobertura de vidros']
    };
    setQuotes([...quotes, newQuote]);
  };

  // Tratar Upload de Arquivos
  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    
    // Adicionar à lista visual de arquivos
    const newFiles = files.map(file => ({
      file,
      name: file.name,
      size: (file.size / 1024 / 1024).toFixed(2) + ' MB',
      status: 'Pendente',
      error: null
    }));

    setUploadedFiles(prev => [...prev, ...newFiles]);
  };

  // Processar arquivo individual com Gemini
  const processFile = async (index) => {
    const fileObj = uploadedFiles[index];
    if (!apiKey) {
      alert("Por favor, configure sua Chave de API nas Configurações para prosseguir.");
      return;
    }

    // Atualizar status para processando
    setUploadedFiles(prev => {
      const updated = [...prev];
      updated[index].status = 'Processando';
      return updated;
    });

    try {
      const base64Data = await fileToBase64(fileObj.file);
      const extractedData = await parseQuoteWithGemini(base64Data, fileObj.file.type, apiKey);
      
      // Adicionar id único para a cotação extraída
      const newQuote = {
        ...extractedData,
        id: 'gemini_' + Date.now() + '_' + index,
        // Garantir que os campos tenham valores padrão se faltarem
        coverages: extractedData.coverages || [],
        exclusions: extractedData.exclusions || [],
        totalPremium: extractedData.totalPremium || 0,
        paymentOptions: extractedData.paymentOptions || 'Não informado',
        deductibleType: extractedData.deductibleType || 'Normal'
      };

      setQuotes(prev => [...prev, newQuote]);
      
      // Atualizar status do arquivo para concluído
      setUploadedFiles(prev => {
        const updated = [...prev];
        updated[index].status = 'Concluído';
        return updated;
      });
    } catch (err) {
      console.error(err);
      setUploadedFiles(prev => {
        const updated = [...prev];
        updated[index].status = 'Erro';
        updated[index].error = err.message || 'Erro desconhecido na análise.';
        return updated;
      });
    }
  };

  // Excluir cotação da lista
  const handleDeleteQuote = (quoteId) => {
    setQuotes(quotes.filter(q => q.id !== quoteId));
  };

  // Obter coberturas únicas para a tabela comparativa
  const getUniqueCoverages = () => {
    const allCoverageNames = new Set();
    quotes.forEach(quote => {
      if (quote.coverages) {
        quote.coverages.forEach(cov => {
          if (cov.name) allCoverageNames.add(cov.name.trim());
        });
      }
    });
    return Array.from(allCoverageNames);
  };

  // Atualizar célula da cotação na tabela comparativa
  const handleCellChange = (quoteId, field, value) => {
    setQuotes(quotes.map(quote => {
      if (quote.id === quoteId) {
        return { ...quote, [field]: value };
      }
      return quote;
    }));
  };

  // Atualizar cobertura específica de uma cotação na tabela
  const handleCoverageChange = (quoteId, covName, cellField, value) => {
    setQuotes(quotes.map(quote => {
      if (quote.id === quoteId) {
        const newCoverages = [...quote.coverages];
        const covIndex = newCoverages.findIndex(c => c.name.trim() === covName.trim());
        
        if (covIndex >= 0) {
          newCoverages[covIndex] = { ...newCoverages[covIndex], [cellField]: value };
        } else {
          // Se a cobertura não existia nessa seguradora, criar uma nova
          newCoverages.push({
            name: covName,
            limit: cellField === 'limit' ? value : 'Não contratada',
            deductible: cellField === 'deductible' ? value : 'Não aplicável'
          });
        }
        return { ...quote, coverages: newCoverages };
      }
      return quote;
    }));
  };

  // Adicionar uma nova linha de cobertura personalizada para todos
  const handleAddNewCoverageRow = () => {
    const newCovName = prompt("Digite o nome da nova cobertura:");
    if (!newCovName) return;

    setQuotes(quotes.map(quote => {
      return {
        ...quote,
        coverages: [
          ...quote.coverages,
          { name: newCovName, limit: 'R$ 0,00', deductible: 'Não aplicável' }
        ]
      };
    }));
  };

  // Adicionar uma nova linha de exclusão a uma seguradora específica
  const handleAddExclusion = (quoteId) => {
    const newExcText = prompt("Digite o novo alerta/exclusão:");
    if (!newExcText) return;

    setQuotes(quotes.map(quote => {
      if (quote.id === quoteId) {
        return {
          ...quote,
          exclusions: [...(quote.exclusions || []), newExcText]
        };
      }
      return quote;
    }));
  };

  // Excluir exclusão de uma seguradora
  const handleDeleteExclusion = (quoteId, indexToDelete) => {
    setQuotes(quotes.map(quote => {
      if (quote.id === quoteId) {
        return {
          ...quote,
          exclusions: quote.exclusions.filter((_, idx) => idx !== indexToDelete)
        };
      }
      return quote;
    }));
  };

  // Gerar Explicação Comparativa com a IA do Gemini
  const handleGenerateAIAnalysis = async () => {
    if (quotes.length === 0) {
      alert("Adicione pelo menos uma cotação para gerar a análise comparativa.");
      return;
    }
    if (!apiKey) {
      alert("Por favor, configure sua Chave de API nas Configurações para gerar a explicação com a IA.");
      return;
    }

    setIsGeneratingAnalysis(true);
    try {
      const clientInfo = { clientName, branch: branch === 'Outro' ? customBranch : branch };
      const analysisText = await generateAIQuotesComparison(quotes, clientInfo, apiKey);
      setAiAnalysis(analysisText);
    } catch (err) {
      console.error(err);
      alert(`Falha ao gerar análise comparativa: ${err.message || 'Erro inesperado'}`);
    } finally {
      setIsGeneratingAnalysis(false);
    }
  };

  // Salvar a apresentação finalizada
  const handleSavePresentation = () => {
    if (!clientName.trim()) {
      alert("O nome do cliente é obrigatório.");
      return;
    }
    if (quotes.length === 0) {
      alert("Adicione e processe pelo menos uma cotação.");
      return;
    }

    const finalBranch = branch === 'Outro' ? customBranch : branch;
    const presentation = {
      id: initialData?.id || 'pres_' + Date.now(),
      clientName: clientName.trim(),
      branch: finalBranch,
      quotes,
      aiAnalysis,
      customBrokerNotes: brokerNotes,
      selectedTheme,
      createdAt: initialData?.createdAt || new Date().toISOString()
    };

    onSave(presentation);
  };

  const nextStep = () => {
    if (currentStep === 1 && !clientName.trim()) {
      alert("Por favor, digite o nome do cliente.");
      return;
    }
    if (currentStep === 2 && quotes.length === 0) {
      alert("Por favor, anexe e processe pelo menos uma cotação para continuar ou crie uma manual.");
      return;
    }
    setCurrentStep(prev => Math.min(prev + 1, 5));
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Cabeçalho do Editor */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>
            {initialData ? 'Editar Apresentação' : 'Criador de Cotação Inteligente'}
          </h2>
          <p style={{ color: 'var(--text-muted)' }}>
            Insira os dados, carregue os arquivos e crie a apresentação perfeita.
          </p>
        </div>
        <button onClick={onCancel} className="btn btn-secondary">
          <ArrowLeft size={16} /> Voltar ao Painel
        </button>
      </div>

      {/* Stepper Visual */}
      <div className="stepper">
        <div className={`step-item ${currentStep === 1 ? 'active' : ''} ${currentStep > 1 ? 'completed' : ''}`}>
          <div className="step-bubble">1</div>
          <span className="step-label">Dados do Cliente</span>
        </div>
        <div className={`step-item ${currentStep === 2 ? 'active' : ''} ${currentStep > 2 ? 'completed' : ''}`}>
          <div className="step-bubble">2</div>
          <span className="step-label">Arquivos & IA</span>
        </div>
        <div className={`step-item ${currentStep === 3 ? 'active' : ''} ${currentStep > 3 ? 'completed' : ''}`}>
          <div className="step-bubble">3</div>
          <span className="step-label">Comparativo Detalhado</span>
        </div>
        <div className={`step-item ${currentStep === 4 ? 'active' : ''} ${currentStep > 4 ? 'completed' : ''}`}>
          <div className="step-bubble">4</div>
          <span className="step-label">Análise de IA & Notas</span>
        </div>
        <div className={`step-item ${currentStep === 5 ? 'active' : ''} ${currentStep > 5 ? 'completed' : ''}`}>
          <div className="step-bubble">5</div>
          <span className="step-label">Visualização Final</span>
        </div>
      </div>

      {/* CONTEÚDO DOS PASSOS */}
      <div className="card">

        {/* PASSO 1: DADOS DO CLIENTE */}
        {currentStep === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <h3 className="card-title">Passo 1: Identificação do Cliente e Seguro</h3>
            <div className="form-group">
              <label className="form-label">Nome do Cliente / Empresa</label>
              <input
                type="text"
                className="form-control"
                placeholder="Ex: Carlos Tejada ou Tejada Enterprise"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Ramo do Seguro</label>
                <select 
                  className="form-control" 
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                >
                  <option value="Automóvel">Automóvel (Auto)</option>
                  <option value="Frotas">Empresarial com Frotas</option>
                  <option value="Residencial">Residencial</option>
                  <option value="Empresarial">Empresarial Geral</option>
                  <option value="Condomínio">Condomínio</option>
                  <option value="Vida">Vida / Saúde</option>
                  <option value="Outro">Outro Ramo</option>
                </select>
              </div>

              {branch === 'Outro' && (
                <div className="form-group">
                  <label className="form-label">Especifique o Ramo</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Ex: Seguro de Transportes"
                    value={customBranch}
                    onChange={(e) => setCustomBranch(e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* PASSO 2: UPLOAD E PROCESSAMENTO DE ARQUIVOS */}
        {currentStep === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <h3 className="card-title">Passo 2: Anexar Cotações das Seguradoras</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Anexe os orçamentos oficiais gerados nas seguradoras (PDF ou Imagem) para que o sistema possa lê-los utilizando inteligência artificial.
            </p>

            {/* Dropzone */}
            <div 
              className="dropzone"
              onClick={() => document.getElementById('file-input').click()}
            >
              <FileUp size={48} className="dropzone-icon" />
              <div>
                <p style={{ fontWeight: '600' }}>Arraste seus PDFs ou clique para selecionar</p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  Suporta arquivos PDF, JPEG ou PNG (Máx: 10MB por arquivo)
                </p>
              </div>
              <input
                id="file-input"
                type="file"
                multiple
                accept="application/pdf, image/jpeg, image/png"
                style={{ display: 'none' }}
                onChange={handleFileUpload}
              />
            </div>

            {/* Lista de Arquivos Anexados */}
            {uploadedFiles.length > 0 && (
              <div style={{ marginTop: '1rem' }}>
                <h4 style={{ fontSize: '0.95rem', marginBottom: '0.75rem' }}>Arquivos Anexados:</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {uploadedFiles.map((file, idx) => (
                    <div key={idx} className="file-badge">
                      <div className="file-badge-info">
                        <span style={{ 
                          width: '8px', 
                          height: '8px', 
                          borderRadius: '50%', 
                          backgroundColor: 
                            file.status === 'Concluído' ? 'var(--secondary)' :
                            file.status === 'Processando' ? 'var(--primary)' :
                            file.status === 'Erro' ? 'var(--danger)' : 'var(--text-muted)'
                        }} />
                        <span className="file-badge-name">{file.name}</span>
                        <span className="file-badge-size">({file.size})</span>
                      </div>
                      
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {file.status === 'Pendente' && (
                          <button 
                            onClick={() => processFile(idx)} 
                            className="btn btn-secondary"
                            style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                          >
                            <Sparkles size={12} style={{ marginRight: '4px', color: 'var(--primary)' }} />
                            Analisar com IA
                          </button>
                        )}

                        {file.status === 'Processando' && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--primary)' }}>
                            <div className="loader-spinner" style={{ width: '14px', height: '14px', borderWidth: '2px' }} />
                            Analisando...
                          </div>
                        )}

                        {file.status === 'Concluído' && (
                          <span style={{ fontSize: '0.75rem', color: 'var(--secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: '600' }}>
                            <CheckCircle2 size={14} /> Analisado!
                          </span>
                        )}

                        {file.status === 'Erro' && (
                          <span style={{ fontSize: '0.75rem', color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: '600' }} title={file.error}>
                            <AlertCircle size={14} /> Falhou
                          </span>
                        )}

                        <button 
                          onClick={() => setUploadedFiles(uploadedFiles.filter((_, i) => i !== idx))} 
                          className="btn btn-ghost"
                          style={{ padding: '0.25rem', color: 'var(--danger)' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Cotações Criadas e Estruturadas */}
            <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h4 style={{ fontSize: '1.1rem' }}>
                  Cotações Prontas ({quotes.length})
                </h4>
                <button 
                  onClick={handleAddManualQuote} 
                  className="btn btn-secondary"
                  style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}
                >
                  <Plus size={14} /> Adicionar Cotação Manual
                </button>
              </div>

              {quotes.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', border: '1px dashed var(--border-color)', borderRadius: 'var(--radius-md)', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Nenhum orçamento processado ainda. Carregue um PDF acima e clique em "Analisar com IA" ou crie uma manualmente.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem' }}>
                  {quotes.map(quote => (
                    <div key={quote.id} className="card" style={{ padding: '1rem', borderLeft: '4px solid var(--primary)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <h5 style={{ fontSize: '1rem', fontWeight: '700' }}>{quote.insurerName}</h5>
                          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Proposta: {quote.proposalNumber}</p>
                        </div>
                        <button 
                          onClick={() => handleDeleteQuote(quote.id)} 
                          style={{ color: 'var(--danger)', background: 'none', border: 'none', cursor: 'pointer' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Prêmio Total:</span>
                        <strong style={{ fontSize: '0.95rem', color: 'var(--primary)' }}>
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(quote.totalPremium)}
                        </strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}

        {/* PASSO 3: COMPARATIVO DETALHADO (TABELA EDITÁVEL) */}
        {currentStep === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 className="card-title">Passo 3: Comparativo Detalhado de Cotações</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Abaixo está a matriz comparativa. Você pode **editar qualquer célula diretamente** para corrigir ou customizar as informações que serão apresentadas ao cliente.
                </p>
              </div>
              <button 
                onClick={handleAddNewCoverageRow} 
                className="btn btn-secondary font-mono"
                style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}
              >
                <ListPlus size={14} style={{ marginRight: '4px' }} /> Adicionar Linha de Cobertura
              </button>
            </div>

            {quotes.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                Nenhuma cotação disponível. Volte ao Passo 2.
              </div>
            ) : (
              <div className="table-container">
                <table className="compare-table">
                  <thead>
                    <tr>
                      <th style={{ width: '220px' }}>Item Comparativo</th>
                      {quotes.map(quote => (
                        <th key={quote.id}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                            <input 
                              type="text" 
                              className="form-control" 
                              style={{ fontWeight: 'bold', fontSize: '0.9rem', padding: '4px 8px' }}
                              value={quote.insurerName}
                              onChange={(e) => handleCellChange(quote.id, 'insurerName', e.target.value)}
                            />
                            <input 
                              type="text" 
                              className="form-control" 
                              style={{ fontSize: '0.75rem', padding: '2px 6px' }}
                              placeholder="Número da Cotação"
                              value={quote.proposalNumber}
                              onChange={(e) => handleCellChange(quote.id, 'proposalNumber', e.target.value)}
                            />
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {/* Linhas principais */}
                    <tr className="section-header">
                      <td colSpan={quotes.length + 1}>Informações Financeiras</td>
                    </tr>
                    <tr>
                      <td style={{ fontWeight: '600' }}>Preço Total (Anual)</td>
                      {quotes.map(quote => (
                        <td key={quote.id}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <span style={{ fontSize: '0.8rem' }}>R$</span>
                            <input
                              type="number"
                              className="form-control"
                              style={{ fontWeight: 'bold', color: 'var(--primary)', padding: '4px 8px' }}
                              value={quote.totalPremium}
                              step="0.01"
                              onChange={(e) => handleCellChange(quote.id, 'totalPremium', parseFloat(e.target.value) || 0)}
                            />
                          </div>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td style={{ fontWeight: '600' }}>Formas de Pagamento</td>
                      {quotes.map(quote => (
                        <td key={quote.id}>
                          <input
                            type="text"
                            className="form-control"
                            style={{ padding: '4px 8px' }}
                            value={quote.paymentOptions}
                            onChange={(e) => handleCellChange(quote.id, 'paymentOptions', e.target.value)}
                          />
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td style={{ fontWeight: '600' }}>Franquia Principal</td>
                      {quotes.map(quote => (
                        <td key={quote.id}>
                          <input
                            type="text"
                            className="form-control"
                            style={{ padding: '4px 8px' }}
                            value={quote.deductibleType}
                            onChange={(e) => handleCellChange(quote.id, 'deductibleType', e.target.value)}
                          />
                        </td>
                      ))}
                    </tr>

                    {/* Coberturas Contratadas */}
                    <tr className="section-header">
                      <td colSpan={quotes.length + 1}>Coberturas Contratadas (LMI / Limites)</td>
                    </tr>
                    {getUniqueCoverages().map((covName, cIdx) => (
                      <tr key={cIdx}>
                        <td style={{ fontWeight: '600', color: 'var(--text-main)' }}>{covName}</td>
                        {quotes.map(quote => {
                          const cov = quote.coverages?.find(c => c.name.trim() === covName.trim()) || { limit: 'Não contratada', deductible: 'Não aplicável' };
                          return (
                            <td key={quote.id}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', minWidth: '40px' }}>LMI:</span>
                                  <input
                                    type="text"
                                    className="form-control"
                                    style={{ fontSize: '0.8rem', padding: '2px 6px' }}
                                    value={cov.limit}
                                    onChange={(e) => handleCoverageChange(quote.id, covName, 'limit', e.target.value)}
                                  />
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', minWidth: '40px' }}>Franq:</span>
                                  <input
                                    type="text"
                                    className="form-control"
                                    style={{ fontSize: '0.8rem', padding: '2px 6px' }}
                                    value={cov.deductible}
                                    onChange={(e) => handleCoverageChange(quote.id, covName, 'deductible', e.target.value)}
                                  />
                                </div>
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}

                    {/* Alertas e Exclusões */}
                    <tr className="section-header">
                      <td colSpan={quotes.length + 1}>Pontos de Atenção / Restrições</td>
                    </tr>
                    <tr>
                      <td style={{ fontWeight: '600' }}>Exclusões & Detalhes</td>
                      {quotes.map(quote => (
                        <td key={quote.id}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            <ul style={{ paddingLeft: '1.2rem', margin: 0, fontSize: '0.8rem' }}>
                              {(quote.exclusions || []).map((exc, eIdx) => (
                                <li key={eIdx} style={{ marginBottom: '0.25rem' }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                                    <span>{exc}</span>
                                    <button 
                                      onClick={() => handleDeleteExclusion(quote.id, eIdx)}
                                      style={{ border: 'none', background: 'none', color: 'var(--danger)', cursor: 'pointer', display: 'inline-flex' }}
                                      title="Remover alerta"
                                    >
                                      &times;
                                    </button>
                                  </div>
                                </li>
                              ))}
                            </ul>
                            <button
                              onClick={() => handleAddExclusion(quote.id)}
                              className="btn btn-secondary"
                              style={{ alignSelf: 'flex-start', padding: '2px 8px', fontSize: '0.7rem', borderRadius: '4px' }}
                            >
                              + Adicionar Alerta
                            </button>
                          </div>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* PASSO 4: EXPLICAÇÃO INTELIGENTE (IA) E MENSAGENS */}
        {currentStep === 4 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <h3 className="card-title">Passo 4: Explicação de Especialista e Destaques</h3>
            
            <div className="alert alert-info">
              <Sparkles size={18} style={{ flexShrink: 0, color: 'var(--primary)' }} />
              <div>
                O sistema pode gerar um texto explicativo em linguagem clara e descomplicada para o seu cliente, detalhando as vantagens de cada opção de acordo com o comparativo do Passo 3.
              </div>
            </div>

            {/* Gerador de Análise */}
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '0.5rem' }}>
              <button 
                onClick={handleGenerateAIAnalysis} 
                disabled={isGeneratingAnalysis}
                className="btn btn-primary"
                style={{ background: 'linear-gradient(135deg, var(--primary) 0%, #16a34a 100%)' }}
              >
                {isGeneratingAnalysis ? (
                  <>
                    <RefreshCw size={16} className="loader-spinner" style={{ animation: 'spin 1s linear infinite', borderLeftColor: '#fff', marginRight: '8px' }} />
                    Analisando Cotações...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    {aiAnalysis ? 'Regerar Explicação com IA' : 'Gerar Explicação Inteligente com IA'}
                  </>
                )}
              </button>
              
              {aiAnalysis && (
                <span style={{ fontSize: '0.85rem', color: 'var(--secondary)', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: '600' }}>
                  <CheckCircle2 size={16} /> Explicação gerada com sucesso!
                </span>
              )}
            </div>

            {/* Editor do Texto da IA */}
            <div className="form-group">
              <label className="form-label">Análise da Cotação (Markdown Suportado)</label>
              <textarea
                className="form-control"
                rows={10}
                value={aiAnalysis}
                onChange={(e) => setAiAnalysis(e.target.value)}
                placeholder="Clique no botão acima para a IA analisar as cotações ou escreva sua própria análise comparativa personalizada..."
                style={{ fontFamily: 'var(--font-body)', fontSize: '0.95rem', lineHeight: '1.6' }}
              />
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)' }} />

            {/* Observações personalizadas do Corretor */}
            <div className="form-group">
              <label className="form-label">Mensagem Padrão Adicional / Observações do Corretor</label>
              <textarea
                className="form-control"
                rows={3}
                value={brokerNotes}
                onChange={(e) => setBrokerNotes(e.target.value)}
                placeholder="Ex: Como seu corretor, recomendo a Allianz devido à melhor rede de oficinas referenciadas em sua região..."
              />
            </div>

            {/* Tema Visual da Apresentação */}
            <div className="form-group">
              <label className="form-label">Tema Visual do Documento do Cliente</label>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input 
                    type="radio" 
                    name="presentation_theme" 
                    value="theme-gold"
                    checked={selectedTheme === 'theme-gold'}
                    onChange={() => setSelectedTheme('theme-gold')}
                  />
                  <span style={{ width: '16px', height: '16px', borderRadius: '50%', backgroundColor: '#c2780e', display: 'inline-block' }}></span>
                  4JGS Ouro/Bronze (Padrão)
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input 
                    type="radio" 
                    name="presentation_theme" 
                    value="theme-navy"
                    checked={selectedTheme === 'theme-navy'}
                    onChange={() => setSelectedTheme('theme-navy')}
                  />
                  <span style={{ width: '16px', height: '16px', borderRadius: '50%', backgroundColor: '#1e3a8a', display: 'inline-block' }}></span>
                  Azul Royal / Executivo
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input 
                    type="radio" 
                    name="presentation_theme" 
                    value="theme-emerald"
                    checked={selectedTheme === 'theme-emerald'}
                    onChange={() => setSelectedTheme('theme-emerald')}
                  />
                  <span style={{ width: '16px', height: '16px', borderRadius: '50%', backgroundColor: '#065f46', display: 'inline-block' }}></span>
                  Verde Premium / Natureza
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input 
                    type="radio" 
                    name="presentation_theme" 
                    value="theme-dark"
                    checked={selectedTheme === 'theme-dark'}
                    onChange={() => setSelectedTheme('theme-dark')}
                  />
                  <span style={{ width: '16px', height: '16px', borderRadius: '50%', backgroundColor: '#0f172a', display: 'inline-block' }}></span>
                  Elegante Escuro / Grafite
                </label>
              </div>
            </div>
          </div>
        )}

        {/* PASSO 5: VISUALIZAÇÃO PRÉVIA E SALVAR */}
        {currentStep === 5 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', alignItems: 'center' }}>
            <h3 className="card-title">Passo 5: Tudo Pronto!</h3>
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', maxWidth: '600px' }}>
              A apresentação foi configurada. Clique no botão de salvar para registrar o documento no seu painel. Em seguida, você poderá visualizá-lo em alta qualidade, imprimir ou gerar o PDF oficial para enviar ao cliente.
            </p>
            
            <div style={{ 
              display: 'flex', 
              flexDirection: 'column', 
              gap: '1rem', 
              border: '1px solid var(--border-color)', 
              padding: '2rem', 
              borderRadius: 'var(--radius-lg)',
              alignItems: 'center',
              backgroundColor: 'var(--bg-app)',
              width: '100%',
              maxWidth: '500px'
            }}>
              <ShieldCheck size={48} style={{ color: 'var(--secondary)' }} />
              <div style={{ textAlign: 'center' }}>
                <h4 style={{ fontSize: '1.2rem', marginBottom: '0.25rem' }}>Resumo da Apresentação</h4>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Cliente: <strong>{clientName}</strong></p>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Ramo: <strong>{branch === 'Outro' ? customBranch : branch}</strong></p>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Cotações Analisadas: <strong>{quotes.length} seguradora(s)</strong></p>
              </div>
            </div>
            
            <button 
              onClick={handleSavePresentation} 
              className="btn btn-success"
              style={{ padding: '0.875rem 2rem', fontSize: '1rem', marginTop: '1rem' }}
            >
              <Save size={20} /> Salvar Apresentação e Abrir
            </button>
          </div>
        )}

      </div>

      {/* Navegação entre passos (Rodapé) */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }} className="no-print">
        <button 
          onClick={prevStep} 
          disabled={currentStep === 1}
          className="btn btn-secondary"
        >
          <ArrowLeft size={16} /> Anterior
        </button>

        <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)', fontWeight: '600' }}>
          Passo {currentStep} de 5
        </span>

        {currentStep < 5 ? (
          <button 
            onClick={nextStep} 
            className="btn btn-primary"
          >
            Avançar <ArrowRight size={16} />
          </button>
        ) : (
          <button 
            onClick={handleSavePresentation} 
            className="btn btn-success"
          >
            <Save size={16} /> Salvar Apresentação
          </button>
        )}
      </div>

    </div>
  );
}
