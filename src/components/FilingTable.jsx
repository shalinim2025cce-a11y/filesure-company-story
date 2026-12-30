import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import {
  formatDateDisplay,
  formatINR,
  formatLakhs,
  formatRawFinancial,
} from '../utils/formatters.js';

function getSummaryMetrics(rec) {
  const f = rec.form.toLowerCase();
  if (f === 'accounts') {
    return `Rev: ${formatLakhs(rec.revenueLakhs)} · P/L: ${formatLakhs(rec.profitLakhs)}`;
  }
  if (f === 'incorporation') {
    return `Capital: ${formatINR(rec.capitalInr)} · ${(rec.directors || []).length} directors`;
  }
  if (f === 'annual return') {
    return rec.shareholders !== null ? `${rec.shareholders} shareholders` : '—';
  }
  if (f === 'share allotment') {
    return `${rec.shares?.toLocaleString('en-IN') ?? 'N/A'} shares · ${formatINR(rec.raisedInr)}`;
  }
  if (f === 'loan registered' || f === 'loan repaid') {
    return `${rec.lender || 'Unknown'} · ${formatINR(rec.amountInr)}`;
  }
  if (f === 'director joined' || f === 'director left') {
    return rec.directorName || '—';
  }
  return '—';
}

export default function FilingTable({ records, flaggedIds }) {
  const [expandedUid, setExpandedUid] = useState(null);

  if (!records || records.length === 0) {
    return (
      <div className="card">
        <div className="card-body">
          <p className="text-muted">No filings match your current search or filter criteria.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 32 }} aria-label="Expand row" />
              <th>Filing ID</th>
              <th>Form Type</th>
              <th>Filed Date</th>
              <th>FY</th>
              <th>Key Details (Normalized)</th>
              <th>Status / Flags</th>
            </tr>
          </thead>
          <tbody>
            {records.map((rec) => {
              const isExpanded = expandedUid === rec.uid;
              const issueBadges = flaggedIds.get(rec.id) || [];

              return (
                <React.Fragment key={rec.uid}>
                  <tr
                    className={`row-clickable ${isExpanded ? 'row-expanded' : ''}`}
                    onClick={() => setExpandedUid(isExpanded ? null : rec.uid)}
                  >
                    <td>
                      {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                    </td>
                    <td>
                      <span className="mono" style={{ fontWeight: 600 }}>
                        {rec.id || 'N/A'}
                      </span>
                    </td>
                    <td>{rec.form}</td>
                    <td className="tabular">
                      <div>{formatDateDisplay(rec.filedIso)}</div>
                      {rec.isNonStandardDateFormat && (
                        <div className="mono" style={{ fontSize: 11, color: '#b45309' }}>
                          raw: {rec.filedRaw}
                        </div>
                      )}
                    </td>
                    <td className="tabular">{rec.financialYear || <span className="text-muted">—</span>}</td>
                    <td className="tabular">{getSummaryMetrics(rec)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                        {rec.isDuplicate && <span className="badge warning">Duplicate copy</span>}
                        {rec.isSuperseded && (
                          <span className="badge warning">Superseded by {rec.supersededById}</span>
                        )}
                        {rec.isMarkedRevised && <span className="badge info">Revised</span>}
                        {issueBadges.includes('Critical') && (
                          <span className="badge critical">Suspected unit error</span>
                        )}
                        {rec.form.toLowerCase() === 'loan repaid' && issueBadges.includes('High') && (
                          <span className="badge high">Date conflict</span>
                        )}
                        {!rec.isDuplicate &&
                          !rec.isSuperseded &&
                          !rec.isMarkedRevised &&
                          !issueBadges.includes('Critical') &&
                          !(rec.form.toLowerCase() === 'loan repaid' && issueBadges.includes('High')) && (
                            <span className="badge neutral">Canonical</span>
                          )}
                      </div>
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr>
                      <td colSpan={7} className="expanded-detail-cell">
                        <div className="expanded-detail-panel">
                          <div>
                            <div
                              style={{
                                fontSize: 11.5,
                                fontWeight: 700,
                                textTransform: 'uppercase',
                                letterSpacing: '0.05em',
                                color: '#475569',
                                marginBottom: 10,
                              }}
                            >
                              Normalized Interpretation
                            </div>
                            <div className="detail-kv-grid">
                              <div>
                                <div className="detail-kv-label">Raw Row Index</div>
                                <div className="detail-kv-value mono">#{rec.rawIndex + 1}</div>
                              </div>
                              <div>
                                <div className="detail-kv-label">Date Format</div>
                                <div className="detail-kv-value">{rec.dateFormat}</div>
                              </div>
                              <div>
                                <div className="detail-kv-label">Canonical Date</div>
                                <div className="detail-kv-value mono">{rec.filedIso || 'Invalid / Missing'}</div>
                              </div>
                              <div>
                                <div className="detail-kv-label">Used in Financials</div>
                                <div className="detail-kv-value">
                                  {rec.form.toLowerCase() === 'accounts'
                                    ? rec.usedInFinancials
                                      ? 'Yes (Active FY record)'
                                      : rec.isDuplicate
                                      ? 'No (Duplicate copy)'
                                      : rec.isSuperseded
                                      ? 'No (Superseded)'
                                      : 'No'
                                    : 'N/A (Non-Accounts)'}
                                </div>
                              </div>
                              {rec.form.toLowerCase() === 'accounts' && (
                                <>
                                  <div>
                                    <div className="detail-kv-label">Original Revenue</div>
                                    <div className="detail-kv-value">
                                      {formatRawFinancial(rec.revenueRaw, rec.unit)}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="detail-kv-label">Original Profit / Loss</div>
                                    <div className="detail-kv-value">
                                      {formatRawFinancial(rec.profitRaw, rec.unit)}
                                    </div>
                                  </div>
                                </>
                              )}
                              {rec.note && (
                                <div style={{ gridColumn: '1 / -1' }}>
                                  <div className="detail-kv-label">Filing Note</div>
                                  <div className="detail-kv-value">{rec.note}</div>
                                </div>
                              )}
                            </div>
                          </div>

                          <div>
                            <div
                              style={{
                                fontSize: 11.5,
                                fontWeight: 700,
                                textTransform: 'uppercase',
                                letterSpacing: '0.05em',
                                color: '#475569',
                                marginBottom: 10,
                              }}
                            >
                              Original Source Record (Unmodified JSON)
                            </div>
                            <pre className="json-viewer">
                              {JSON.stringify(rec.rawRecord, null, 2)}
                            </pre>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
