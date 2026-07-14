import { useState } from 'react';
import Header from '../components/Header.jsx';
import IncidentInput from '../components/IncidentInput.jsx';
import AnalysisResult from '../components/AnalysisResult.jsx';
import AnalysisHistory from '../components/AnalysisHistory.jsx';
import LoadingState from '../components/LoadingState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { analyzeIncident } from '../services/api.js';
import { useTheme } from '../hooks/useTheme.js';

function HomePage() {
  const { theme, toggleTheme } = useTheme();
  const [content, setContent] = useState('');
  const [analyzedContent, setAnalyzedContent] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const handleAnalyze = async () => {
    if (isAnalyzing) return;
    setIsAnalyzing(true);
    setError('');
    try {
      const result = await analyzeIncident(content);
      setAnalysis(result);
      setAnalyzedContent(content);
    } catch (err) {
      setError(err.message || 'Analiz sırasında beklenmeyen bir hata oluştu.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSelectFromHistory = (fullAnalysis) => {
    setAnalysis(fullAnalysis);
    setAnalyzedContent(fullAnalysis.inputContent || '');
    setContent(fullAnalysis.inputContent || '');
    setError('');
  };

  return (
    <div className="app-shell">
      <Header theme={theme} onToggleTheme={toggleTheme} onOpenHistory={() => setIsHistoryOpen(true)} />

      <main className="app-main">
        <IncidentInput
          value={content}
          onChange={setContent}
          onAnalyze={handleAnalyze}
          isAnalyzing={isAnalyzing}
        />

        <ErrorMessage message={error} onDismiss={() => setError('')} />

        {isAnalyzing && <LoadingState />}

        {!isAnalyzing && analysis && (
          <AnalysisResult analysis={analysis} originalContent={analyzedContent} />
        )}
      </main>

      <AnalysisHistory
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        onSelect={handleSelectFromHistory}
      />
    </div>
  );
}

export default HomePage;
