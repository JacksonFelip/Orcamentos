import React, { useState, useEffect } from 'react';
import { ArrowLeft, Edit, Printer, ChevronRight, MessageSquare, Briefcase, Calendar, ShieldCheck, Mail, Phone, Globe } from 'lucide-react';

export default function PresentationView({ presentation, onBack, onEdit }) {
  const { clientName, branch, quotes, aiAnalysis, customBrokerNotes, selectedTheme, createdAt } = presentation;
  const [theme, setTheme] = useState(selectedTheme || 'theme-gold');

  // Carregar dados da corretora salvos
  const [brokerInfo, setBrokerInfo] = useState({
    name: 'JGS Corretores de Seguros',
    email: 'contato@jgs.com.br',
    phone: '(11) 99999-9999',
    details: 'Sua segurança é o nosso compromisso.'
  });

  useEffect(() => {
    const savedName = localStorage.getItem('broker_name');
    const savedEmail = localStorage.getItem('broker_email');
    const savedPhone = localStorage.getItem('broker_phone');
    const savedDetails = localStorage.getItem('broker_details');

    setBrokerInfo({
      name: savedName || 'JGS Corretores de Seguros',
      email: savedEmail || 'contato@jgs.com.br',
      phone: savedPhone || '(11) 99999-9999',
      details: savedDetails || 'Sua segurança é o nosso compromisso.'
    });
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
    } catch (e) {
      return dateStr;
    }
  };

  // Coberturas únicas para a tabela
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

  // Parser de Markdown em JSX
  const renderMarkdown = (text) => {
    if (!text) return null;
    const lines = text.split('\n');
    let insideList = false;
    let listItems = [];
    const elements = [];

    const flushList = (key) => {
      if (listItems.length > 0) {
        elements.push(
          <ul key={`list-${key}`} style={{ marginLeft: '1.5rem', marginBottom: '1rem', listStyleType: 'disc' }}>
            {listItems}
          </ul>
        );
        listItems = [];
        insideList = false;
      }
    };

    lines.forEach((line, idx) => {
      const trimmed = line.trim();

      // Títulos
      if (trimmed.startsWith('###')) {
        flushList(idx);
        elements.push(
          <h4 key={idx} style={{
            fontSize: '1.15rem',
            color: 'var(--primary)',
            marginTop: '1.25rem',
            marginBottom: '0.5rem',
            fontFamily: 'var(--font-heading)',
            fontWeight: '700'
          }}>
            {trimmed.replace('###', '').trim()}
          </h4>
        );
      } else if (trimmed.startsWith('##') || trimmed.startsWith('#')) {
        flushList(idx);
        elements.push(
          <h3 key={idx} style={{
            fontSize: '1.35rem',
            color: 'var(--primary)',
            marginTop: '1.5rem',
            marginBottom: '0.75rem',
            fontFamily: 'var(--font-heading)',
            fontWeight: '700'
          }}>
            {trimmed.replace(/^#+\s+/, '').trim()}
          </h3>
        );
      }
      // Itens de lista
      else if (trimmed.startsWith('-') || trimmed.startsWith('*')) {
        insideList = true;
        const content = trimmed.substring(1).trim();
        listItems.push(
          <li key={`li-${idx}`} style={{ marginBottom: '0.35rem', color: '#334155', fontSize: '0.95rem' }}>
            {parseBold(content)}
          </li>
        );
      }
      // Parágrafo vazio
      else if (trimmed === '') {
        flushList(idx);
      }
      // Parágrafo padrão
      else {
        flushList(idx);
        elements.push(
          <p key={idx} style={{ marginBottom: '0.85rem', color: '#334155', fontSize: '0.95rem', lineHeight: '1.6' }}>
            {parseBold(trimmed)}
          </p>
        );
      }
    });

    flushList('final');
    return elements;
  };

  const parseBold = (text) => {
    const parts = text.split(/\*\*(.*?)\*\*/g);
    return parts.map((part, i) => {
      if (i % 2 === 1) {
        return <strong key={i} style={{ color: '#0f172a', fontWeight: '700' }}>{part}</strong>;
      }
      return part;
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

      {/* Barra de Ações (Oculta na Impressão) */}
      <div className="no-print" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-color)',
        padding: '1rem 1.5rem',
        borderRadius: 'var(--radius-lg)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button onClick={onBack} className="btn btn-secondary">
            <ArrowLeft size={16} /> Voltar ao Painel
          </button>
          <button onClick={onEdit} className="btn btn-secondary">
            <Edit size={16} /> Editar Cotação
          </button>
        </div>

        {/* Seletor de Temas */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '600' }}>Tema da Apresentação:</span>
          <div style={{ display: 'flex', gap: '0.35rem' }}>
            <button
              onClick={() => setTheme('theme-gold')}
              style={{ width: '20px', height: '20px', borderRadius: '50%', backgroundColor: '#c2780e', border: theme === 'theme-gold' ? '2px solid var(--text-main)' : 'none', cursor: 'pointer' }}
              title="JGS Gold"
            />
            <button
              onClick={() => setTheme('theme-navy')}
              style={{ width: '20px', height: '20px', borderRadius: '50%', backgroundColor: '#1e3a8a', border: theme === 'theme-navy' ? '2px solid var(--text-main)' : 'none', cursor: 'pointer' }}
              title="Navy Premium"
            />
            <button
              onClick={() => setTheme('theme-emerald')}
              style={{ width: '20px', height: '20px', borderRadius: '50%', backgroundColor: '#065f46', border: theme === 'theme-emerald' ? '2px solid var(--text-main)' : 'none', cursor: 'pointer' }}
              title="Emerald Green"
            />
            <button
              onClick={() => setTheme('theme-dark')}
              style={{ width: '20px', height: '20px', borderRadius: '50%', backgroundColor: '#0f172a', border: theme === 'theme-dark' ? '2px solid var(--text-main)' : 'none', cursor: 'pointer' }}
              title="Elegant Dark"
            />
          </div>
        </div>

        <button onClick={handlePrint} className="btn btn-primary">
          <Printer size={16} /> Imprimir / Salvar PDF
        </button>
      </div>

      {/* DOCUMENTO DA APRESENTAÇÃO */}
      <div className={`presentation-view ${theme}`}>

        {/* Topo / Capa */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <img src="/logo.jpg" alt="Logo 4JGS" className="presentation-cover-logo" />
          <div style={{ textAlign: 'right', fontSize: '0.85rem', color: '#64748b' }}>
            <p style={{ fontWeight: '700', color: '#0f172a' }}>{brokerInfo.name}</p>
            <p>{brokerInfo.email}</p>
            <p>{brokerInfo.phone}</p>
          </div>
        </div>

        <div className="presentation-header">
          <div className="presentation-header-left">
            <h1>Estudo Comparativo de Seguros</h1>
            <p>Apresentação comercial de propostas e coberturas recomendadas</p>
          </div>
          <div style={{ fontSize: '0.875rem', color: '#64748b', textAlign: 'right' }}>
            <p>Emitido em: {formatDate(createdAt)}</p>
          </div>
        </div>

        {/* Metadados */}
        <div className="presentation-meta-grid">
          <div className="meta-field">
            <span className="meta-field-label">Cliente / Proponente</span>
            <span className="meta-field-value">{clientName}</span>
          </div>
          <div className="meta-field">
            <span className="meta-field-label">Ramo Comercial</span>
            <span className="meta-field-value" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <Briefcase size={16} style={{ color: 'var(--primary)' }} />
              {branch}
            </span>
          </div>
        </div>

        {/* Mensagem Inicial */}
        <div style={{ color: '#334155', fontSize: '0.95rem', lineHeight: '1.6' }}>
          <p>
            Prezado(a) <strong>{clientName}</strong>,
          </p>
          <p style={{ marginTop: '0.5rem' }}>
            Realizamos uma ampla consulta nas principais seguradoras do mercado para encontrar a proteção ideal para o seu perfil. Analisamos as condições técnicas de cada companhia e consolidamos abaixo as opções que oferecem a melhor cobertura com os prêmios mais vantajosos.
          </p>
        </div>

        {/* Tabela de Cotações */}
        <div className="presentation-section">
          <h2>Matriz Comparativa das Seguradoras</h2>
          <div className="table-container" style={{ margin: 0, border: '1px solid #cbd5e1' }}>
            <table className="compare-table" style={{ color: '#000000' }}>
              <thead>
                <tr>
                  <th style={{ backgroundColor: '#f1f5f9', color: '#0f172a', fontWeight: 'bold', width: '240px' }}>
                    Coberturas e Condições
                  </th>
                  {quotes.map(quote => (
                    <th key={quote.id} style={{ backgroundColor: '#f1f5f9', color: '#0f172a', fontWeight: 'bold', textAlign: 'center' }}>
                      <div style={{ fontSize: '1.1rem', color: 'var(--primary)' }}>{quote.insurerName}</div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 'normal', color: '#64748b', marginTop: '0.15rem' }}>
                        Cálculo nº: {quote.proposalNumber}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {/* Financeiro */}
                <tr className="section-header">
                  <td colSpan={quotes.length + 1} style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
                    Valores e Forma de Pagamento
                  </td>
                </tr>
                <tr>
                  <td style={{ fontWeight: '600' }}>Investimento Total (Anual)</td>
                  {quotes.map(quote => (
                    <td key={quote.id} style={{ textAlign: 'center', fontWeight: '700', fontSize: '1.05rem', color: 'var(--primary)' }}>
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(quote.totalPremium)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td style={{ fontWeight: '600' }}>Opções de Parcelamento</td>
                  {quotes.map(quote => (
                    <td key={quote.id} style={{ textAlign: 'center', fontSize: '0.85rem' }}>
                      {quote.paymentOptions}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td style={{ fontWeight: '600' }}>Franquia Principal</td>
                  {quotes.map(quote => (
                    <td key={quote.id} style={{ textAlign: 'center', fontWeight: '600' }}>
                      {quote.deductibleType}
                    </td>
                  ))}
                </tr>

                {/* Coberturas */}
                <tr className="section-header">
                  <td colSpan={quotes.length + 1} style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
                    Garantias Contratadas (LMI / Franquias)
                  </td>
                </tr>
                {getUniqueCoverages().map((covName, cIdx) => (
                  <tr key={cIdx}>
                    <td style={{ fontWeight: '600' }}>{covName}</td>
                    {quotes.map(quote => {
                      const cov = quote.coverages?.find(c => c.name.trim() === covName.trim()) || { limit: 'Não contratada', deductible: 'Não aplicável' };
                      return (
                        <td key={quote.id} style={{ fontSize: '0.85rem' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', alignItems: 'center', textAlign: 'center' }}>
                            <div><strong>Limite:</strong> {cov.limit}</div>
                            {cov.deductible && cov.deductible !== 'Não aplicável' && (
                              <div style={{ color: '#64748b', fontSize: '0.75rem' }}>
                                <strong>Franq:</strong> {cov.deductible}
                              </div>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}

                {/* Exclusões */}
                <tr className="section-header">
                  <td colSpan={quotes.length + 1} style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
                    Notas de Atenção por Seguradora
                  </td>
                </tr>
                <tr>
                  <td style={{ fontWeight: '600' }}>Alertas do Corretor</td>
                  {quotes.map(quote => (
                    <td key={quote.id} style={{ verticalAlign: 'top', fontSize: '0.8rem' }}>
                      {quote.exclusions && quote.exclusions.length > 0 ? (
                        <ul style={{ paddingLeft: '1rem', margin: 0, textAlign: 'left' }}>
                          {quote.exclusions.map((exc, eIdx) => (
                            <li key={eIdx} style={{ marginBottom: '0.25rem', color: '#475569' }}>{exc}</li>
                          ))}
                        </ul>
                      ) : (
                        <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Nenhuma restrição listada</span>
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Quebra de página controlada na impressão se houver muito conteúdo */}
        <div className="page-break" style={{ height: '1px' }} />

        {/* Explicação Inteligente com IA */}
        {aiAnalysis && (
          <div className="presentation-section">
            <h2>Análise Técnica da Corretora</h2>
            <div className="ai-analysis-box">
              <div className="ai-analysis-content">
                {renderMarkdown(aiAnalysis)}
              </div>
            </div>
          </div>
        )}

        {/* Notas Extras do Corretor */}
        {customBrokerNotes && (
          <div className="presentation-section">
            <h2>Recomendações e Notas Adicionais</h2>
            <div style={{
              padding: '1.25rem',
              borderLeft: '4px solid var(--primary)',
              backgroundColor: '#f8fafc',
              borderRadius: '0 8px 8px 0',
              fontSize: '0.95rem',
              color: '#334155',
              lineHeight: '1.6'
            }}>
              {customBrokerNotes.split('\n').map((para, pIdx) => (
                <p key={pIdx} style={{ marginBottom: pIdx < customBrokerNotes.split('\n').length - 1 ? '0.5rem' : 0 }}>{para}</p>
              ))}
            </div>
          </div>
        )}

        {/* Rodapé da Apresentação */}
        <div className="presentation-footer">
          <div className="broker-card">
            <div className="broker-avatar">
              {brokerInfo.name ? brokerInfo.name.substring(0, 2).toUpperCase() : '4J'}
            </div>
            <div className="broker-info">
              <h5>{brokerInfo.name}</h5>
              <p>{brokerInfo.email} | {brokerInfo.phone}</p>
            </div>
          </div>

          <div style={{ textAlign: 'right', fontSize: '0.8rem' }}>
            <p>{brokerInfo.details}</p>
            <p style={{ marginTop: '0.25rem', fontWeight: 'bold', color: 'var(--primary)' }}>4JGS Corretores de Seguros</p>
          </div>
        </div>

      </div>

    </div>
  );
}
