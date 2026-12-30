import React from 'react';
import {
  Building2,
  Calendar,
  MapPin,
  Hash,
  FileStack,
  IndianRupee,
  TrendingUp,
  Percent,
  AlertTriangle,
  Users,
  ArrowRight,
  Landmark,
} from 'lucide-react';
import KPICard from '../components/KPICard.jsx';
import RevenueChart from '../components/RevenueChart.jsx';
import ProfitChart from '../components/ProfitChart.jsx';
import ExecutiveSummary from '../components/ExecutiveSummary.jsx';
import {
  formatDateDisplay,
  formatINR,
  formatLakhs,
  formatPercent,
  NOT_AVAILABLE,
} from '../utils/formatters.js';

export default function Dashboard({
  normalizedData,
  financialModel,
  anomalyReport,
  executiveSummary,
  onNavigate,
}) {
  const { companyProfile, stats } = normalizedData;
  const { kpis, series, suspectedUnitMismatches, missingYears } = financialModel;

  const hasUnitMismatch = suspectedUnitMismatches.length > 0;
  const criticalIssues = anomalyReport.issues.filter((i) => i.severity === 'Critical');

  return (
    <>
      {/* Critical data alert banner */}
      {criticalIssues.length > 0 && (
        <div className="alert-banner critical" role="alert">
          <div className="alert-banner-body">
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              <strong>Data integrity alert:</strong> {criticalIssues[0].title}. All default KPIs
              and charts reflect literal reported values without silent modification.
            </div>
          </div>
          <button
            type="button"
            className="btn-link-inline"
            onClick={() => onNavigate('quality')}
          >
            Inspect finding →
          </button>
        </div>
      )}

      {/* Company Overview Profile Card */}
      <section className="company-hero" aria-label="Company overview">
        <div className="company-hero-top">
          <div>
            <div className="company-name-row">
              <h2 className="company-name">{companyProfile.name}</h2>
              <span className="badge neutral">
                {companyProfile.status === NOT_AVAILABLE ? 'Status: Not available' : companyProfile.status}
              </span>
            </div>
            <div className="company-tags">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Hash size={13} />
                CIN:{' '}
                <span className={companyProfile.cin === NOT_AVAILABLE ? 'text-muted' : 'mono'}>
                  {companyProfile.cin}
                </span>
              </span>
              <span>·</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Calendar size={13} />
                Incorporated: {formatDateDisplay(companyProfile.incorporationDate)}
              </span>
              <span>·</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <FileStack size={13} />
                {stats.uniqueFilingCount} unique filings ({stats.rawFilingCount} raw)
              </span>
            </div>
          </div>

          <div className="hero-actions">
            <button type="button" className="btn" onClick={() => onNavigate('timeline')}>
              View Timeline
            </button>
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('financials')}>
              <span>Deep Dive Financials</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>

        <div className="company-meta-grid">
          <div>
            <div className="meta-item-label">
              <Hash size={12} /> CIN
            </div>
            <div className={`meta-item-value ${companyProfile.cin === NOT_AVAILABLE ? 'muted' : 'mono'}`}>
              {companyProfile.cin}
            </div>
            {companyProfile.cin === NOT_AVAILABLE && (
              <div className="meta-item-sub">Not provided in source JSON</div>
            )}
          </div>

          <div>
            <div className="meta-item-label">
              <Building2 size={12} /> Company Status
            </div>
            <div className={`meta-item-value ${companyProfile.status === NOT_AVAILABLE ? 'muted' : ''}`}>
              {companyProfile.status}
            </div>
            {companyProfile.status === NOT_AVAILABLE && (
              <div className="meta-item-sub">Not provided in source JSON</div>
            )}
          </div>

          <div>
            <div className="meta-item-label">
              <MapPin size={12} /> Registered Office
            </div>
            <div className={`meta-item-value ${companyProfile.registeredOffice === NOT_AVAILABLE ? 'muted' : ''}`}>
              {companyProfile.registeredOffice}
            </div>
            {companyProfile.registeredOffice === NOT_AVAILABLE && (
              <div className="meta-item-sub">Not provided in source JSON</div>
            )}
          </div>

          <div>
            <div className="meta-item-label">
              <Calendar size={12} /> Latest Financial Year
            </div>
            <div className="meta-item-value tabular">
              {companyProfile.latestFinancialYear ? `FY ${companyProfile.latestFinancialYear}` : NOT_AVAILABLE}
            </div>
            <div className="meta-item-sub">
              {kpis.reportedYearCount} of {kpis.expectedYearCount} FYs available
              {missingYears.length > 0 ? ` (${missingYears.join(', ')} missing)` : ''}
            </div>
          </div>

          <div>
            <div className="meta-item-label">
              <IndianRupee size={12} /> Initial Paid-Up Capital
            </div>
            <div className="meta-item-value tabular">
              {companyProfile.paidUpCapitalInr !== null
                ? formatINR(companyProfile.paidUpCapitalInr)
                : NOT_AVAILABLE}
            </div>
            {companyProfile.totalAdditionalRaisedInr && (
              <div className="meta-item-sub">
                + {formatINR(companyProfile.totalAdditionalRaisedInr)} raised via allotment
              </div>
            )}
          </div>

          <div>
            <div className="meta-item-label">
              <Users size={12} /> Directors (Current)
            </div>
            <div className="meta-item-value">
              {companyProfile.activeDirectors.length > 0
                ? companyProfile.activeDirectors.map((d) => d.name).join(', ')
                : NOT_AVAILABLE}
            </div>
            {companyProfile.formerDirectors.length > 0 && (
              <div className="meta-item-sub">
                Former: {companyProfile.formerDirectors.map((d) => d.name).join(', ')}
              </div>
            )}
          </div>

          <div>
            <div className="meta-item-label">
              <Users size={12} /> Latest Shareholders
            </div>
            <div className="meta-item-value tabular">
              {companyProfile.latestShareholders !== null
                ? companyProfile.latestShareholders
                : NOT_AVAILABLE}
            </div>
            {companyProfile.latestShareholdersFy && (
              <div className="meta-item-sub">Per FY {companyProfile.latestShareholdersFy} Annual return</div>
            )}
          </div>

          <div>
            <div className="meta-item-label">
              <Landmark size={12} /> Total Debt Events
            </div>
            <div className="meta-item-value tabular">
              {companyProfile.loanRegistrations.length > 0
                ? formatINR(companyProfile.loanRegistrations[0].amountInr)
                : 'None recorded'}
            </div>
            {companyProfile.loanRepayments.length > 0 && (
              <div className="meta-item-sub" style={{ color: '#c2410c' }}>
                Repayment date conflict flagged
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Primary KPI Cards */}
      <section className="kpi-grid" aria-label="Key financial metrics">
        <KPICard
          label={`Latest Reported Revenue (${kpis.latestFy ? `FY ${kpis.latestFy}` : 'N/A'})`}
          value={formatLakhs(kpis.latestRevenueLakhs)}
          icon={IndianRupee}
          iconTone="blue"
          tag="Reported"
          tagType="reported"
          subtext={
            kpis.latestRevenueLakhs !== null
              ? `≈ ₹${(kpis.latestRevenueLakhs / 100).toFixed(2)} Cr`
              : NOT_AVAILABLE
          }
        />

        <KPICard
          label={`Latest Profit / Loss (${kpis.latestFy ? `FY ${kpis.latestFy}` : 'N/A'})`}
          value={formatLakhs(kpis.latestProfitLakhs)}
          icon={TrendingUp}
          iconTone={kpis.latestProfitLakhs !== null && kpis.latestProfitLakhs < 0 ? 'danger' : 'teal'}
          tag="Reported"
          tagType="reported"
          isNegative={kpis.latestProfitLakhs !== null && kpis.latestProfitLakhs < 0}
          subtext={`${kpis.profitableYears} profitable / ${kpis.lossYears} loss FYs`}
        />

        <KPICard
          label="Revenue Growth (YoY)"
          value={
            hasUnitMismatch
              ? 'Verify unit*'
              : kpis.latestRevenueYoYPct !== null
              ? formatPercent(kpis.latestRevenueYoYPct, { showSign: true })
              : NOT_AVAILABLE
          }
          icon={TrendingUp}
          iconTone={hasUnitMismatch ? 'warning' : 'blue'}
          tag="Derived"
          tagType="derived"
          badge={hasUnitMismatch ? `Raw: ${formatPercent(kpis.latestRevenueYoYPct, { showSign: true })}` : null}
          badgeTone="critical"
          subtext={
            kpis.latestRevenueYoYNote
              ? kpis.latestRevenueYoYNote
              : kpis.priorFyLabel
              ? `vs FY ${kpis.priorFyLabel}`
              : 'No prior consecutive FY'
          }
        />

        <KPICard
          label="Latest Profit Margin"
          value={kpis.latestMargin !== null ? formatPercent(kpis.latestMargin) : NOT_AVAILABLE}
          icon={Percent}
          iconTone="teal"
          tag="Derived"
          tagType="derived"
          subtext={
            financialModel.cagrPct !== null
              ? `${financialModel.cagrSpanYears}-yr revenue CAGR: ${formatPercent(financialModel.cagrPct)}`
              : 'Net profit ÷ revenue'
          }
        />
      </section>

      {/* Core Charts Row */}
      <section className="grid-2" aria-label="Primary financial charts">
        <RevenueChart data={series} />
        <ProfitChart data={series} />
      </section>

      {/* Executive Summary + Board Snapshot */}
      <ExecutiveSummary
        summary={executiveSummary}
        onNavigateQuality={() => onNavigate('quality')}
      />

      {/* Directors & Data Health Snapshot */}
      <section className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Board of Directors History</h3>
              <p className="card-subtitle">Reconstructed chronologically from incorporation & director filings</p>
            </div>
          </div>
          <div className="card-body compact">
            <div className="directors-list">
              {companyProfile.directors.map((dir) => (
                <div className="director-row" key={dir.name}>
                  <div>
                    <div className="director-name">{dir.name}</div>
                    <div className="director-dates">
                      Appointed: {formatDateDisplay(dir.appointedDate)}
                      {dir.resignedDate ? ` · Resigned: ${formatDateDisplay(dir.resignedDate)}` : ''}
                    </div>
                  </div>
                  <span className={`badge ${dir.status === 'Active' ? 'success' : 'neutral'}`}>
                    {dir.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Data Quality Snapshot</h3>
              <p className="card-subtitle">Automated checks across all {stats.rawFilingCount} raw filing records</p>
            </div>
            <button type="button" className="btn" onClick={() => onNavigate('quality')}>
              Full Audit →
            </button>
          </div>
          <div className="card-body compact">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {Object.entries(anomalyReport.severityCounts).map(([sev, count]) => (
                <div
                  key={sev}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    borderRadius: 6,
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <span className={`badge ${sev.toLowerCase()}`}>{sev}</span>
                  <span className="tabular" style={{ fontWeight: 600, fontSize: 13.5 }}>
                    {count} {count === 1 ? 'finding' : 'findings'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
