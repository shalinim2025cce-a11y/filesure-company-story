import React from 'react';
import {
  TrendingUp,
  AlertTriangle,
  Users,
  FileWarning,
  Info,
  CheckCircle2,
} from 'lucide-react';

export default function ExecutiveSummary({ summary, onNavigateQuality }) {
  return (
    <section className="card" aria-labelledby="exec-summary-title">
      <div className="card-header">
        <div>
          <h2 id="exec-summary-title" className="card-title">
            Executive Summary
            <span className="kpi-tag derived">Rule-based</span>
          </h2>
          <p className="card-subtitle">
            Plain-English synthesis generated transparently from verified filing records
          </p>
        </div>
        {summary.verificationItems.length > 0 && (
          <button type="button" className="btn" onClick={onNavigateQuality}>
            <AlertTriangle size={14} style={{ color: '#c2410c' }} />
            <span>{summary.verificationItems.length} items need verification</span>
          </button>
        )}
      </div>

      <div className="card-body">
        <div className="summary-lead">{summary.overallDirection}</div>

        <div className="summary-columns">
          <div className="summary-box">
            <div className="summary-box-title">
              <TrendingUp size={15} style={{ color: '#047857' }} />
              <span>Positive Developments</span>
            </div>
            <ul className="summary-list">
              {summary.positives.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="summary-box">
            <div className="summary-box-title">
              <AlertTriangle size={15} style={{ color: '#be123c' }} />
              <span>Key Risks & Negative Movements</span>
            </div>
            <ul className="summary-list">
              {summary.negatives.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="summary-box">
            <div className="summary-box-title">
              <Users size={15} style={{ color: '#0d9488' }} />
              <span>Governance, Capital & Loan Events</span>
            </div>
            <ul className="summary-list">
              {summary.corporateEvents.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="summary-box">
            <div className="summary-box-title">
              <FileWarning size={15} style={{ color: '#b45309' }} />
              <span>Data Limitations & Verification Queue</span>
            </div>
            <ul className="summary-list">
              {summary.limitations.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        {summary.verificationItems.length > 0 && (
          <div
            style={{
              marginTop: 14,
              padding: '12px 14px',
              background: '#fff7ed',
              border: '1px solid #fed7aa',
              borderRadius: 8,
            }}
          >
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: '#9a3412',
                marginBottom: 6,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <CheckCircle2 size={14} />
              <span>Priority Items Requiring Human Verification</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {summary.verificationItems.slice(0, 6).map((item) => (
                <span
                  key={item.id}
                  className={`badge ${item.severity.toLowerCase()}`}
                  title={item.affected}
                >
                  {item.severity}: {item.title}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="summary-method-note">
          <Info size={13} />
          <span>{summary.methodNote}</span>
        </div>
      </div>
    </section>
  );
}
