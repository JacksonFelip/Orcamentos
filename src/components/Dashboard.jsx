import React from 'react';
import { Plus, FileText, ClipboardList, ShieldAlert, ShieldCheck, ChevronRight, Trash2, Calendar, User } from 'lucide-react';

export default function Dashboard({ presentations, onCreateNew, onView, onDelete, hasApiKey }) {

  // Agrupar estatísticas
  const totalPresentations = presentations.length;
  const recentQuote = totalPresentations > 0 ? presentations[0] : null;

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch (e) {
      return dateStr;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

      {/* Mensagem de Boas-vindas e Ação Principal */}
      <div className="card" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1.5rem',
        background: 'linear-gradient(135deg, var(--bg-card) 0%, rgba(217, 119, 6, 0.05) 100%)',
        border: '1px solid var(--border-color)'
      }}>
        <div style={{ flex: '1', minWidth: '300px' }}>
          <h2 style={{ fontSize: '1.75rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            Olá, Corretor!
          </h2>
          <p style={{ color: 'var(--text-muted)' }}>
            Bem-vindo ao seu painel inteligente de orçamentos. Aqui você pode criar apresentações comparativas interativas de coberturas, franquias e preços para encantar seus clientes.
          </p>

          {!hasApiKey && (
            <div className="alert alert-warning" style={{ marginTop: '1rem', marginBottom: 0 }}>
              <ShieldAlert size={18} style={{ flexShrink: 0 }} />
              <div>
                <strong>Atenção:</strong> Você precisa configurar sua <strong>Chave de API do Gemini</strong> nas Configurações para poder analisar arquivos em PDF/imagem automaticamente.
              </div>
            </div>
          )}
        </div>

        <button
          onClick={onCreateNew}
          className="btn btn-primary"
          style={{ padding: '0.875rem 1.75rem', fontSize: '1rem' }}
        >
          <Plus size={20} />
          Nova Apresentação
        </button>
      </div>

      {/* KPI Row */}
      <div className="dashboard-grid">
        <div className="card kpi-card">
          <div className="kpi-icon" style={{ backgroundColor: 'rgba(194, 120, 14, 0.1)' }}>
            <ClipboardList size={24} />
          </div>
          <div className="kpi-info">
            <h4>Apresentações Criadas</h4>
            <p>{totalPresentations}</p>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-icon" style={{ backgroundColor: 'rgba(22, 163, 74, 0.1)', color: 'var(--secondary)' }}>
            <FileText size={24} />
          </div>
          <div className="kpi-info">
            <h4>Última Cotação</h4>
            <p style={{ fontSize: '1.1rem', fontWeight: '600', marginTop: '0.25rem' }}>
              {recentQuote ? `${recentQuote.clientName} (${recentQuote.branch})` : 'Nenhuma criada'}
            </p>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-icon" style={{
            backgroundColor: hasApiKey ? 'rgba(22, 163, 74, 0.1)' : 'rgba(220, 38, 38, 0.1)',
            color: hasApiKey ? 'var(--secondary)' : 'var(--danger)'
          }}>
            {hasApiKey ? <ShieldCheck size={24} /> : <ShieldAlert size={24} />}
          </div>
          <div className="kpi-info">
            <h4>Status de Inteligência IA</h4>
            <p style={{ fontSize: '1.1rem', fontWeight: '600', marginTop: '0.25rem' }}>
              {hasApiKey ? 'IA Pronta para Análise' : 'Chave não cadastrada'}
            </p>
          </div>
        </div>
      </div>

      {/* Histórico de Apresentações */}
      <div>
        <h3 style={{ fontSize: '1.35rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <FileText size={20} style={{ color: 'var(--primary)' }} />
          Apresentações Recentes
        </h3>

        {totalPresentations === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '3.5rem 2rem', color: 'var(--text-muted)' }}>
            <ClipboardList size={48} style={{ margin: '0 auto 1rem', opacity: 0.4, color: 'var(--primary)' }} />
            <p style={{ fontWeight: '600', fontSize: '1.1rem', marginBottom: '0.25rem' }}>Nenhum orçamento cadastrado ainda</p>
            <p style={{ fontSize: '0.9rem', marginBottom: '1.5rem' }}>Crie sua primeira apresentação de cotações de forma rápida clicando no botão abaixo.</p>
            <button onClick={onCreateNew} className="btn btn-secondary">
              <Plus size={16} /> Começar Agora
            </button>
          </div>
        ) : (
          <div className="history-list">
            {presentations.map((presentation) => (
              <div key={presentation.id} className="history-item">
                <div className="history-item-info">
                  <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {presentation.clientName}
                    <span className="badge badge-outline" style={{ fontSize: '0.7rem' }}>
                      {presentation.branch}
                    </span>
                  </h4>
                  <div className="history-item-meta">
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Calendar size={12} /> {formatDate(presentation.createdAt)}
                    </span>
                    <span>•</span>
                    <span>
                      {presentation.quotes ? presentation.quotes.length : 0} Seguradora(s) comparada(s)
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <button
                    onClick={() => onView(presentation)}
                    className="btn btn-secondary"
                    style={{ padding: '0.5rem 1rem' }}
                  >
                    Visualizar Apresentação
                    <ChevronRight size={16} />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm("Tem certeza que deseja excluir esta apresentação?")) {
                        onDelete(presentation.id);
                      }
                    }}
                    className="btn btn-ghost"
                    style={{ padding: '0.5rem', color: 'var(--danger)' }}
                    title="Excluir"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
