import React from 'react';
import { ShieldAlert, CheckCircle2, HelpCircle } from 'lucide-react';

export default function RiskCard({ issue }) {
  const sevKey = String(issue.severity || 'info').toLowerCase();

  return (
    <article className={`risk-card ${sevKey}`}>
      <div className="risk-card-header">
        <div>
          <h4 className="risk-title">{issue.title}</h4>
          <div className="risk-meta-row">
            <span className={`badge ${sevKey}`}>{issue.severity}</span>
            <span>{issue.category}</span>
            <span>·</span>
            <span className="mono">{issue.affected}</span>
          </div>
        </div>
        <div>
          {issue.requiresVerification ? (
            <span className="badge high">
              <HelpCircle size={11} />
              Human verification required
            </span>
          ) : (
            <span className="badge success">
              <CheckCircle2 size={11} />
              Handled automatically
            </span>
          )}
        </div>
      </div>

      <div className="risk-grid">
        <div className="risk-field">
          <div className="risk-field-label">Evidence from Dataset</div>
          <div className="risk-field-text">{issue.evidence}</div>
        </div>
        <div className="risk-field">
          <div className="risk-field-label">How the Application Handled It</div>
          <div className="risk-field-text">{issue.handling}</div>
        </div>
      </div>

      {issue.isDataError && (
        <div style={{ marginTop: 10, fontSize: 12, color: '#475569', display: 'flex', alignItems: 'center', gap: 6 }}>
          <ShieldAlert size={13} />
          <span>
            <strong>Classification:</strong> {issue.isDataError}
          </span>
        </div>
      )}
    </article>
  );
}
