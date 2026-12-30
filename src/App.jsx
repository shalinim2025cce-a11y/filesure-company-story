import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Database, Info, RefreshCw } from 'lucide-react';
import Sidebar from './components/Sidebar.jsx';
import Header from './components/Header.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Financials from './pages/Financials.jsx';
import Timeline from './pages/Timeline.jsx';
import DataQuality from './pages/DataQuality.jsx';
import Filings from './pages/Filings.jsx';
import { loadFilingsDataset } from './utils/dataLoader.js';
import { normalizeDataset } from './utils/dataNormalizer.js';
import { buildFinancialModel } from './utils/financialCalculations.js';
import { detectAnomalies } from './utils/anomalyDetector.js';
import { buildTimeline } from './utils/timelineBuilder.js';
import { generateExecutiveSummary } from './utils/summaryGenerator.js';

export default function App() {
  const [rawDataset, setRawDataset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activePage, setActivePage] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const fetchDataset = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await loadFilingsDataset('/filings.json');
      setRawDataset(data);
    } catch (err) {
      setError(err.message || 'Unable to load the filings dataset.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDataset();
  }, []);

  const processed = useMemo(() => {
    if (!rawDataset) return null;
    try {
      const normalizedData = normalizeDataset(rawDataset);
      const financialModel = buildFinancialModel(normalizedData);
      const anomalyReport = detectAnomalies(normalizedData, financialModel);
      const timelineEvents = buildTimeline(normalizedData, financialModel, anomalyReport);
      const executiveSummary = generateExecutiveSummary(
        normalizedData,
        financialModel,
        anomalyReport
      );
      return {
        normalizedData,
        financialModel,
        anomalyReport,
        timelineEvents,
        executiveSummary,
      };
    } catch (err) {
      return { processingError: err.message || 'Error processing filing records.' };
    }
  }, [rawDataset]);

  const handleNavigate = (pageId) => {
    setActivePage(pageId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Loading State
  if (loading) {
    return (
      <div className="state-screen" role="status" aria-live="polite">
        <div className="spinner" />
        <h2 className="state-title">Loading filing records…</h2>
        <p className="state-message">
          Reading <span className="mono">public/filings.json</span>, normalizing units, and running
          automated data-quality checks.
        </p>
      </div>
    );
  }

  // Error State
  if (error || processed?.processingError) {
    return (
      <div className="state-screen" role="alert">
        <div className="state-icon-box error">
          <AlertCircle size={24} />
        </div>
        <h2 className="state-title">Could not load company filings</h2>
        <p className="state-message">{error || processed?.processingError}</p>
        <button type="button" className="btn btn-primary" onClick={fetchDataset}>
          <RefreshCw size={14} />
          Retry Loading
        </button>
      </div>
    );
  }

  // Empty Dataset State
  if (!processed || processed.normalizedData.stats.rawFilingCount === 0) {
    return (
      <div className="state-screen">
        <div className="state-icon-box">
          <Database size={24} />
        </div>
        <h2 className="state-title">No filing records found</h2>
        <p className="state-message">
          <span className="mono">public/filings.json</span> loaded successfully, but its{' '}
          <span className="mono">filings</span> array is empty.
        </p>
        <button type="button" className="btn" onClick={fetchDataset}>
          <RefreshCw size={14} />
          Reload Dataset
        </button>
      </div>
    );
  }

  const { normalizedData, financialModel, anomalyReport, timelineEvents, executiveSummary } =
    processed;

  const criticalCount = anomalyReport.severityCounts.Critical || 0;
  const criticalAndHighCount = criticalCount + (anomalyReport.severityCounts.High || 0);

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        onNavigate={handleNavigate}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        issueCount={anomalyReport.issues.length}
        criticalCount={criticalCount}
        rawFilingCount={normalizedData.stats.rawFilingCount}
        uniqueFilingCount={normalizedData.stats.uniqueFilingCount}
      />

      <div className="main-area">
        <Header
          activePage={activePage}
          companyName={normalizedData.companyProfile.name}
          criticalAndHighCount={criticalAndHighCount}
          latestFy={normalizedData.companyProfile.latestFinancialYear}
          onOpenMenu={() => setMobileMenuOpen(true)}
          onNavigateQuality={() => handleNavigate('quality')}
        />

        <main className="page-content">
          {normalizedData.datasetNote && (
            <div className="dataset-notice" role="note">
              <div className="dataset-notice-left">
                <Info size={15} style={{ flexShrink: 0 }} />
                <span>
                  <strong>Source dataset notice:</strong> “{normalizedData.datasetNote}” — All
                  metrics shown below are derived directly from{' '}
                  <span className="mono">public/filings.json</span> without adding fabricated
                  fields.
                </span>
              </div>
            </div>
          )}

          {activePage === 'overview' && (
            <Dashboard
              normalizedData={normalizedData}
              financialModel={financialModel}
              anomalyReport={anomalyReport}
              executiveSummary={executiveSummary}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'financials' && (
            <Financials financialModel={financialModel} />
          )}

          {activePage === 'timeline' && (
            <Timeline timelineEvents={timelineEvents} />
          )}

          {activePage === 'quality' && (
            <DataQuality anomalyReport={anomalyReport} />
          )}

          {activePage === 'filings' && (
            <Filings normalizedData={normalizedData} anomalyReport={anomalyReport} />
          )}
        </main>

        <footer className="app-footer">
          <span>
            FileSure — Company Story Dashboard · All financial figures standardized to ₹ Lakhs for
            comparison
          </span>
          <span>
            Original source records preserved in Filing Explorer · Zero external backend required
          </span>
        </footer>
      </div>
    </div>
  );
}
