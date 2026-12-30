import React, { useState } from 'react';
import { AlertTriangle, Calculator, Info } from 'lucide-react';
import RevenueChart from '../components/RevenueChart.jsx';
import ProfitChart from '../components/ProfitChart.jsx';
import ComparisonChart from '../components/ComparisonChart.jsx';
import GrowthChart from '../components/GrowthChart.jsx';
import { formatLakhs, formatPercent, formatRawFinancial } from '../utils/formatters.js';

export default function Financials({ financialModel }) {
  const [useHypothetical, setUseHypothetical] = useState(false);

  const { series, hypotheticalSeries, suspectedUnitMismatches, kpis, hypotheticalKpis } =
    financialModel;

  const hasMismatch = suspectedUnitMismatches.length > 0;
  const activeSeries = useHypothetical && hasMismatch ? hypotheticalSeries : series;

  return (
    <>
      {/* Optional What-If Unit Verification Control */}
      {hasMismatch && (
        <div className={`whatif-bar ${useHypothetical ? 'active' : ''}`}>
          <div style={{ maxWidth: 740 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
              <AlertTriangle size={15} style={{ color: useHypothetical ? '#6d28d9' : '#be123c' }} />
              <strong style={{ fontSize: 13.5 }}>
                Suspected unit mismatch detected in FY {suspectedUnitMismatches[0].financialYear} (
                {suspectedUnitMismatches[0].record.id})
              </strong>
              <span className={`badge ${useHypothetical ? 'info' : 'neutral'}`}>
                {useHypothetical ? 'What-if active' : 'Showing literal reported values'}
              </span>
            </div>
            <div style={{ fontSize: 12.5, color: '#475569' }}>
              FY {suspectedUnitMismatches[0].financialYear} is labeled{' '}
              <strong>{suspectedUnitMismatches[0].reportedUnit}</strong> (
              {suspectedUnitMismatches[0].record.revenueRaw} rev /{' '}
              {suspectedUnitMismatches[0].record.profitRaw} profit). Toggle this switch only to
              preview the hypothetical <strong>{suspectedUnitMismatches[0].suspectedUnit}</strong>{' '}
              interpretation ({formatLakhs(suspectedUnitMismatches[0].hypotheticalRevenueLakhs)}{' '}
              rev / {formatLakhs(suspectedUnitMismatches[0].hypotheticalProfitLakhs)} profit).
              Source records are never modified.
            </div>
          </div>

          <button
            type="button"
            className="toggle-switch"
            style={{ background: 'transparent', border: 'none', padding: 0 }}
            onClick={() => setUseHypothetical((v) => !v)}
            role="switch"
            aria-checked={useHypothetical}
          >
            <span className={`toggle-track ${useHypothetical ? 'on' : ''}`}>
              <span className="toggle-thumb" />
            </span>
            <span>Preview as Crores</span>
          </button>
        </div>
      )}

      {/* Summary Strip */}
      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Cumulative Revenue ({kpis.reportedYearCount} FYs)</span>
            <Calculator size={15} style={{ color: '#1d4ed8' }} />
          </div>
          <div className="kpi-value">
            {formatLakhs(
              useHypothetical && hypotheticalKpis
                ? hypotheticalKpis.cumulativeRevenueLakhs
                : kpis.cumulativeRevenueLakhs
            )}
          </div>
          <div className="kpi-footer">
            <span className="kpi-tag derived">Derived</span>
            <span>{useHypothetical ? 'What-if total' : 'Reported sum'}</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Cumulative Net Profit</span>
            <Calculator size={15} style={{ color: '#0d9488' }} />
          </div>
          <div className="kpi-value">
            {formatLakhs(
              useHypothetical && hypotheticalKpis
                ? hypotheticalKpis.cumulativeProfitLakhs
                : kpis.cumulativeProfitLakhs
            )}
          </div>
          <div className="kpi-footer">
            <span className="kpi-tag derived">Derived</span>
            <span>Excludes missing FY(s)</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Peak Reported Revenue</span>
            <Info size={15} style={{ color: '#1d4ed8' }} />
          </div>
          <div className="kpi-value">{formatLakhs(kpis.peakRevenueRow?.revenueLakhs)}</div>
          <div className="kpi-footer">
            <span className="kpi-tag reported">Reported</span>
            <span>FY {kpis.peakRevenueRow?.financialYear || 'N/A'}</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Latest Revenue YoY Growth</span>
            <Info size={15} style={{ color: '#6d28d9' }} />
          </div>
          <div className="kpi-value">
            {formatPercent(
              useHypothetical && hypotheticalKpis
                ? hypotheticalKpis.latestRevenueYoYPct
                : kpis.latestRevenueYoYPct,
              { showSign: true }
            )}
          </div>
          <div className="kpi-footer">
            <span className="kpi-tag derived">Derived</span>
            <span>
              {useHypothetical
                ? 'If prior FY in crores'
                : 'Using literal reported prior FY'}
            </span>
          </div>
        </div>
      </section>

      {/* Four Interactive Charts */}
      <section className="grid-2">
        <RevenueChart data={activeSeries} useHypothetical={useHypothetical} />
        <ProfitChart data={activeSeries} useHypothetical={useHypothetical} />
      </section>

      <section className="grid-2">
        <ComparisonChart data={activeSeries} />
        <GrowthChart data={activeSeries} useHypothetical={useHypothetical} />
      </section>

      {/* Year-by-Year Audit Table */}
      <section className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              Year-by-Year Financial Table (Normalized vs. Original Reported)
            </h3>
            <p className="card-subtitle">
              Clearly distinguishes reported source figures from derived calculations (YoY growth & margin).
            </p>
          </div>
          <span className="badge neutral">Common Unit: ₹ Lakhs</span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Financial Year</th>
                <th>Filing Ref</th>
                <th className="align-right">Original Reported</th>
                <th className="align-right">Revenue (₹ L)</th>
                <th className="align-right">Profit / Loss (₹ L)</th>
                <th className="align-right">YoY Rev % (Derived)</th>
                <th className="align-right">Net Margin % (Derived)</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {activeSeries.map((row) => {
                if (row.isMissing) {
                  return (
                    <tr key={row.financialYear} className="row-missing">
                      <td className="tabular" style={{ fontWeight: 600 }}>
                        FY {row.financialYear}
                      </td>
                      <td className="text-muted">—</td>
                      <td className="align-right text-muted">Missing filing</td>
                      <td className="align-right text-muted">Not available</td>
                      <td className="align-right text-muted">Not available</td>
                      <td className="align-right text-muted">—</td>
                      <td className="align-right text-muted">—</td>
                      <td>
                        <span className="badge danger">Missing FY</span>
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr key={row.financialYear}>
                    <td className="tabular" style={{ fontWeight: 600 }}>
                      FY {row.financialYear}
                    </td>
                    <td className="mono">{row.filingId}</td>
                    <td className="align-right text-muted" style={{ fontSize: 12 }}>
                      <div>Rev: {formatRawFinancial(row.revenueRaw, row.reportedUnit)}</div>
                      <div>P/L: {formatRawFinancial(row.profitRaw, row.reportedUnit)}</div>
                    </td>
                    <td className="align-right tabular" style={{ fontWeight: 600 }}>
                      {formatLakhs(row.revenueLakhs)}
                    </td>
                    <td
                      className={`align-right tabular ${
                        row.profitLakhs < 0 ? 'text-negative' : 'text-positive'
                      }`}
                    >
                      {formatLakhs(row.profitLakhs)}
                    </td>
                    <td className="align-right tabular">
                      {row.revenueYoYPct !== null ? (
                        <span
                          className={
                            row.revenueYoYPct < 0 ? 'text-negative' : ''
                          }
                        >
                          {formatPercent(row.revenueYoYPct, { showSign: true })}
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="align-right tabular">
                      {row.profitMargin !== null ? (
                        <span className={row.profitMargin < 0 ? 'text-negative' : ''}>
                          {formatPercent(row.profitMargin)}
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                        {row.isRevised && (
                          <span className="badge info" title={`Supersedes ${row.supersedesId}`}>
                            Revised
                          </span>
                        )}
                        {row.reportedUnit !== 'lakhs' && (
                          <span className="badge neutral">From {row.reportedUnit}</span>
                        )}
                        {row.isPartialYear && (
                          <span className="badge neutral">Partial year</span>
                        )}
                        {row.isSuspectedUnitMismatch && !useHypothetical && (
                          <span className="badge critical">Suspected unit error</span>
                        )}
                        {row.isHypotheticalAdjusted && useHypothetical && (
                          <span className="badge" style={{ background: '#f5f3ff', color: '#6d28d9', borderColor: '#ddd6fe' }}>
                            What-if: Crores
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
