import React, { useState, useEffect } from 'react';
import { Key, User, Mail, Phone, ShieldCheck, Check, HelpCircle, Eye, EyeOff } from 'lucide-react';

export default function Settings({ onSave }) {
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [brokerName, setBrokerName] = useState('JGS Corretores');
  const [brokerEmail, setBrokerEmail] = useState('contato@jgs.com.br');
  const [brokerPhone, setBrokerPhone] = useState('(11) 99999-9999');
  const [brokerDetails, setBrokerDetails] = useState('Sua segurança é o nosso compromisso.');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    // Carregar configurações salvas do localStorage
    const savedKey = localStorage.getItem('gemini_api_key') || '';
    const savedName = localStorage.getItem('broker_name') || 'JGS Corretores';
    const savedEmail = localStorage.getItem('broker_email') || 'contato@jgs.com.br';
    const savedPhone = localStorage.getItem('broker_phone') || '(11) 99999-9999';
    const savedDetails = localStorage.getItem('broker_details') || 'Sua segurança é o nosso compromisso.';

    setApiKey(savedKey);
    setBrokerName(savedName);
    setBrokerEmail(savedEmail);
    setBrokerPhone(savedPhone);
    setBrokerDetails(savedDetails);
  }, []);

  const handleSave = (e) => {
    e.preventDefault();
    localStorage.setItem('gemini_api_key', apiKey.trim());
    localStorage.setItem('broker_name', brokerName.trim());
    localStorage.setItem('broker_email', brokerEmail.trim());
    localStorage.setItem('broker_phone', brokerPhone.trim());
    localStorage.setItem('broker_details', brokerDetails.trim());

    setSaved(true);
    if (onSave) {
      onSave({
        apiKey: apiKey.trim(),
        brokerName: brokerName.trim(),
        brokerEmail: brokerEmail.trim(),
        brokerPhone: brokerPhone.trim(),
        brokerDetails: brokerDetails.trim()
      });
    }

    setTimeout(() => {
      setSaved(false);
    }, 3000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div>
        <h2 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>Configurações do Sistema</h2>
        <p style={{ color: 'var(--text-muted)' }}>
          Configure suas credenciais da API do Gemini e seus dados de contato como Corretor.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '2rem' }}>
        {/* Formulário de Configurações */}
        <form onSubmit={handleSave} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <h3 className="card-title">
            <ShieldCheck size={20} style={{ color: 'var(--primary)' }} />
            Dados da Corretora & API
          </h3>

          {/* Gemini API Key */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Chave de API do Gemini (Google AI Studio)</span>
              <span style={{ fontSize: '0.75rem', color: apiKey ? 'var(--success)' : 'var(--danger)' }}>
                {apiKey ? 'Configurada' : 'Não configurada'}
              </span>
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type={showKey ? "text" : "password"}
                className="form-control"
                placeholder="Cole sua AI Studio API Key (AIzaSy...)"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                style={{ paddingRight: '2.5rem' }}
              />
              <button
                type="button"
                className="theme-switch"
                onClick={() => setShowKey(!showKey)}
                style={{ position: 'absolute', right: '8px', zIndex: 10, background: 'transparent' }}
                title={showKey ? "Ocultar Chave" : "Mostrar Chave"}
              >
                {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)' }} />

          {/* Informações do Corretor */}
          <div className="form-group">
            <label className="form-label">Nome do Corretor / Empresa</label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <User size={16} style={{ position: 'absolute', left: '12px', color: 'var(--text-muted)' }} />
              <input
                type="text"
                className="form-control"
                style={{ paddingLeft: '2.25rem' }}
                value={brokerName}
                onChange={(e) => setBrokerName(e.target.value)}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">E-mail de Contato</label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Mail size={16} style={{ position: 'absolute', left: '12px', color: 'var(--text-muted)' }} />
                <input
                  type="email"
                  className="form-control"
                  style={{ paddingLeft: '2.25rem' }}
                  value={brokerEmail}
                  onChange={(e) => setBrokerEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Telefone / WhatsApp</label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Phone size={16} style={{ position: 'absolute', left: '12px', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  className="form-control"
                  style={{ paddingLeft: '2.25rem' }}
                  value={brokerPhone}
                  onChange={(e) => setBrokerPhone(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Mensagem Padrão / Rodapé da Apresentação</label>
            <textarea
              className="form-control"
              rows={3}
              value={brokerDetails}
              onChange={(e) => setBrokerDetails(e.target.value)}
              placeholder="Ex: Qualquer dúvida, estamos à disposição para prestar esclarecimentos."
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }}>
            {saved ? (
              <>
                <Check size={16} /> Configurações Salvas!
              </>
            ) : (
              <>Salvar Alterações</>
            )}
          </button>
        </form>

        {/* Guia de Ajuda de Chave API */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <h3 className="card-title">
            <HelpCircle size={20} style={{ color: 'var(--primary)' }} />
            Como obter uma API Key gratuita do Gemini?
          </h3>

          <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            Este sistema utiliza inteligência artificial da Google para ler os PDFs das seguradoras e estruturar o comparativo. Para isso, você precisa de uma chave de conexão pessoal.
          </p>

          <div className="api-key-help" style={{ borderLeft: '4px solid var(--primary)' }}>
            <h4 style={{ fontSize: '0.9rem', fontWeight: '700', marginBottom: '0.25rem' }}>Passo a Passo Rápido:</h4>
            <ol style={{ fontSize: '0.85rem', lineHeight: '1.5' }}>
              <li>Acesse o site <a href="https://aistudio.google.com/" target="_blank" rel="noopener noreferrer" style={{ fontWeight: '600', textDecoration: 'underline' }}>Google AI Studio</a>.</li>
              <li>Entre com a sua conta do Gmail (Google).</li>
              <li>No canto superior esquerdo, clique no botão azul <strong>"Get API key"</strong>.</li>
              <li>Clique em <strong>"Create API key"</strong> (Criar chave de API).</li>
              <li>Selecione a opção <strong>"Create API key in new project"</strong> ou selecione um projeto existente.</li>
              <li>Copie a chave gerada (um texto longo que começa com <code>AIzaSy...</code>) e cole no campo de configuração ao lado.</li>
              <li>Clique em <strong>"Salvar Alterações"</strong>.</li>
            </ol>
          </div>

          <div className="alert alert-info" style={{ marginTop: '0.5rem', marginBottom: 0 }}>
            <span>
              <strong>Nota de Privacidade:</strong> A sua chave de API fica armazenada localmente apenas no seu navegador e é enviada diretamente aos servidores da Google para processar seus arquivos. Nós não temos acesso e não salvamos a sua chave em servidores externos.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
