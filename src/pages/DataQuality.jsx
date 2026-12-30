import React, { useMemo, useState } from 'react';
import { BookOpen, AlertTriangle } from 'lucide-react';
import RiskCard from '../components/RiskCard.jsx';

const SEVERITIES = ['Critical', 'High', 'Medium', 'Low', 'Info'];

export default function DataQuality({ anomalyReport }) {
  const [selectedSeverity, setSelectedSeverity] = useState('All');
  const [onlyVerification, setOnlyVerification] = useState(false);

  const filteredIssues = useMemo(() => {
    return anomalyReport.issues.filter((issue) => {
      if (selectedSeverity !== 'All' && issue.severity !== selectedSeverity) return false;
      if (onlyVerification && !issue.requiresVerification) return false;
      return true;
    });
  }, [anomalyReport.issues, selectedSeverity, onlyVerification]);

  return (
    <>
      <div className="alert-banner info">
        <div className="alert-banner-body">
          <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Analytical principle:</strong> Not every unusual figure is an error. Genuine
            business volatility (such as rapid early scaling or pandemic-era losses) is clearly
            distinguished from likely clerical or structural errors, and suspicious records are{' '}
            <strong>never silently deleted or altered</strong>.
          </div>
        </div>
      </div>

      {/* Interactive Severity Filter Strip */}
      <section className="severity-summary-grid" aria-label="Filter findings by severity">
        {SEVERITIES.map((sev) => {
          const isActive = selectedSeverity === sev;
          const color =
            sev === 'Critical'
              ? '#be123c'
              : sev === 'High'
              ? '#c2410c'
              : sev === 'Medium'
              ? '#b45309'
              : sev === 'Low'
              ? '#1d4ed8'
              : '#0f766e';
          return (
            <button
              key={sev}
              type="button"
              className={`severity-pill-card ${isActive ? 'active' : ''}`}
              onClick={() => setSelectedSeverity(isActive ? 'All' : sev)}
            >
              <div className="severity-pill-count" style={{ color }}>
                {anomalyReport.severityCounts[sev] || 0}
              </div>
              <div className="severity-pill-label">{sev} severity</div>
            </button>
          );
        })}
      </section>

      {/* Filter Bar */}
      <div className="controls-bar" style={{ justifyContent: 'space-between' }}>
        <div className="chip-group">
          <button
            type="button"
            className={`filter-chip ${selectedSeverity === 'All' ? 'active' : ''}`}
            onClick={() => setSelectedSeverity('All')}
          >
            All ({anomalyReport.issues.length})
          </button>
          <button
            type="button"
            className={`filter-chip ${onlyVerification ? 'active' : ''}`}
            onClick={() => setOnlyVerification((v) => !v)}
          >
            Requires human verification ({anomalyReport.verificationCount})
          </button>
        </div>
        <span className="text-muted" style={{ fontSize: 12.5 }}>
          Showing {filteredIssues.length} of {anomalyReport.issues.length} findings
        </span>
      </div>

      {/* Findings List */}
      <section className="risk-list" aria-label="Detected data quality issues">
        {filteredIssues.length === 0 ? (
          <div className="card">
            <div className="card-body">
              <p className="text-muted">No findings match the selected severity filter.</p>
            </div>
          </div>
        ) : (
          filteredIssues.map((issue) => <RiskCard key={issue.id} issue={issue} />)
        )}
      </section>

      {/* Transparent Methodology Table */}
      <section className="card" aria-labelledby="methodology-title">
        <div className="card-header">
          <div>
            <h3 id="methodology-title" className="card-title">
              <BookOpen size={16} style={{ color: '#1d4ed8' }} />
              Transparent Data-Quality Methodology
            </h3>
            <p className="card-subtitle">
              Exact rules, thresholds, and handling policies executed in <span className="mono">src/utils/anomalyDetector.js</span>
            </p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Check Category</th>
                <th>Detection Rule</th>
                <th>Threshold / Trigger</th>
                <th>Handling Policy</th>
                <th>Default Severity</th>
              </tr>
            </thead>
            <tbody>
              {anomalyReport.methodology.map((rule) => (
                <tr key={rule.id}>
                  <td style={{ fontWeight: 600 }}>{rule.name}</td>
                  <td style={{ color: '#475569' }}>{rule.rule}</td>
                  <td className="mono" style={{ fontSize: 12 }}>
                    {rule.threshold}
                  </td>
                  <td style={{ color: '#475569' }}>{rule.handling}</td>
                  <td>
                    <span className={`badge ${rule.severity.split(' ')[0].toLowerCase()}`}>
                      {rule.severity}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
