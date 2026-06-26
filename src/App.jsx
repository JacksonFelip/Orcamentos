import React, { useState, useEffect } from 'react';
import {
  ClipboardList, Settings as SettingsIcon, Sun, Moon, Sparkles,
  HelpCircle, ChevronRight, CheckCircle2, ShieldAlert
} from 'lucide-react';

import Dashboard from './components/Dashboard';
import PresentationEditor from './components/PresentationEditor';
import PresentationView from './components/PresentationView';
import Settings from './components/Settings';

export default function App() {
  const [currentPage, setCurrentPage] = useState('dashboard'); // 'dashboard', 'editor', 'view', 'settings'
  const [presentations, setPresentations] = useState([]);
  const [currentPresentation, setCurrentPresentation] = useState(null);
  const [apiKey, setApiKey] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Carregar dados iniciais do localStorage
  useEffect(() => {
    // Carregar chave de API
    const savedKey = localStorage.getItem('gemini_api_key') || '';
    setApiKey(savedKey);

    // Carregar apresentações
    const savedPresentations = localStorage.getItem('presentations_list');
    if (savedPresentations) {
      try {
        setPresentations(JSON.parse(savedPresentations));
      } catch (e) {
        console.error("Erro ao ler apresentações salvas:", e);
      }
    }

    // Carregar preferência de tema escuro
    const savedDarkMode = localStorage.getItem('dark_mode') === 'true';
    setIsDarkMode(savedDarkMode);
    if (savedDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  // Alternar Dark Mode
  const toggleDarkMode = () => {
    const nextMode = !isDarkMode;
    setIsDarkMode(nextMode);
    localStorage.setItem('dark_mode', nextMode.toString());
    if (nextMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  // Salvar/Cadastrar credenciais
  const handleSettingsSave = (config) => {
    setApiKey(config.apiKey);
  };

  // Salvar apresentação (criar ou atualizar)
  const handleSavePresentation = (presentation) => {
    let updatedList;
    const exists = presentations.some(p => p.id === presentation.id);

    if (exists) {
      updatedList = presentations.map(p => p.id === presentation.id ? presentation : p);
    } else {
      updatedList = [presentation, ...presentations];
    }

    setPresentations(updatedList);
    localStorage.setItem('presentations_list', JSON.stringify(updatedList));
    setCurrentPresentation(presentation);
    setCurrentPage('view');
  };

  // Excluir apresentação
  const handleDeletePresentation = (id) => {
    const updatedList = presentations.filter(p => p.id !== id);
    setPresentations(updatedList);
    localStorage.setItem('presentations_list', JSON.stringify(updatedList));

    if (currentPresentation && currentPresentation.id === id) {
      setCurrentPresentation(null);
    }
  };

  const handleEditPresentation = (presentation) => {
    setCurrentPresentation(presentation);
    setCurrentPage('editor');
  };

  const handleViewPresentation = (presentation) => {
    setCurrentPresentation(presentation);
    setCurrentPage('view');
  };

  const handleCreateNew = () => {
    setCurrentPresentation(null);
    setCurrentPage('editor');
  };

  return (
    <div className="app-container">

      {/* Cabeçalho Global (Oculto na Impressão) */}
      <header className="header no-print">
        <div className="header-logo" style={{ cursor: 'pointer' }} onClick={() => setCurrentPage('dashboard')}>
          <img src="/logo.jpg" alt="Logo 4JGS" />
          <div className="header-logo-text">
            <h1>JGS Corretores de Seguros</h1>
            <span>Apresentador de Cotações</span>
          </div>
        </div>

        <div className="header-actions">
          {/* Navegação Secundária */}
          <nav style={{ display: 'flex', gap: '0.5rem', marginRight: '1rem' }}>
            <button
              onClick={() => setCurrentPage('dashboard')}
              className={`btn ${currentPage === 'dashboard' ? 'btn-secondary' : 'btn-ghost'}`}
              style={{ padding: '0.5rem 1rem' }}
            >
              <ClipboardList size={16} /> Painel
            </button>
            <button
              onClick={() => setCurrentPage('settings')}
              className={`btn ${currentPage === 'settings' ? 'btn-secondary' : 'btn-ghost'}`}
              style={{ padding: '0.5rem 1rem' }}
            >
              <SettingsIcon size={16} /> Configurações
            </button>
          </nav>

          {/* Toggle de Dark Mode */}
          <button
            onClick={toggleDarkMode}
            className="theme-switch"
            title={isDarkMode ? "Ativar Modo Claro" : "Ativar Modo Escuro"}
          >
            {isDarkMode ? <Sun size={20} style={{ color: '#fbbf24' }} /> : <Moon size={20} />}
          </button>
        </div>
      </header>

      {/* Área de Conteúdo Principal */}
      <main className="main-content">
        {currentPage === 'dashboard' && (
          <Dashboard
            presentations={presentations}
            onCreateNew={handleCreateNew}
            onView={handleViewPresentation}
            onDelete={handleDeletePresentation}
            hasApiKey={!!apiKey}
          />
        )}

        {currentPage === 'editor' && (
          <PresentationEditor
            apiKey={apiKey}
            onSave={handleSavePresentation}
            onCancel={() => setCurrentPage('dashboard')}
            initialData={currentPresentation}
          />
        )}

        {currentPage === 'view' && currentPresentation && (
          <PresentationView
            presentation={currentPresentation}
            onBack={() => setCurrentPage('dashboard')}
            onEdit={() => handleEditPresentation(currentPresentation)}
          />
        )}

        {currentPage === 'settings' && (
          <Settings onSave={handleSettingsSave} />
        )}
      </main>

    </div>
  );
}
