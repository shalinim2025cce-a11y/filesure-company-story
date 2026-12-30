import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceLine,
} from 'recharts';
import { formatLakhs, formatPercent, formatRawFinancial } from '../utils/formatters.js';

function RevenueTooltip({ active, payload, useHypothetical }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;

  if (row.isMissing) {
    return (
      <div className="chart-tooltip">
        <div className="chart-tooltip-title">
          <span>FY {row.financialYear}</span>
          <span className="badge danger">Missing</span>
        </div>
        <div className="chart-tooltip-note" style={{ borderTop: 'none', marginTop: 0 }}>
          No Accounts filing found for this financial year. Left blank intentionally (not zero).
        </div>
      </div>
    );
  }

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-title">
        <span>FY {row.financialYear}</span>
        <span className="mono text-muted">{row.filingId}</span>
      </div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-label">
          <span className="chart-tooltip-dot" style={{ background: row.isSuspectedUnitMismatch ? '#be123c' : '#1d4ed8' }} />
          <span>{useHypothetical && row.isHypotheticalAdjusted ? 'What-if Revenue' : 'Revenue (Normalized)'}</span>
        </span>
        <span className="chart-tooltip-val">{formatLakhs(row.revenueLakhs)}</span>
      </div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-label">YoY Growth (Derived)</span>
        <span className="chart-tooltip-val">
          {row.revenueYoYPct !== null ? formatPercent(row.revenueYoYPct, { showSign: true }) : 'N/A'}
        </span>
      </div>
      <div className="chart-tooltip-note">
        Original reported: <strong>{formatRawFinancial(row.revenueRaw, row.reportedUnit)}</strong>
        {row.isRevised ? ' · Revised filing' : ''}
        {row.isSuspectedUnitMismatch && !useHypothetical
          ? ' · Flagged: suspected unit mismatch'
          : ''}
        {useHypothetical && row.isHypotheticalAdjusted
          ? ' · Hypothetical crore conversion applied (not official)'
          : ''}
      </div>
    </div>
  );
}

export default function RevenueChart({ data, useHypothetical = false }) {
  const missingLabels = data
    .filter((d) => d.isMissing)
    .map((d) => `FY ${d.financialYear}`);
  const missingText =
    missingLabels.length > 0
      ? ` Missing ${missingLabels.join(', ')} shown as blank gap.`
      : '';

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">
            Revenue by Financial Year
            <span className="kpi-tag reported">₹ Lakhs</span>
            {useHypothetical && <span className="badge" style={{ background: '#f5f3ff', color: '#6d28d9', borderColor: '#ddd6fe' }}>What-if Active</span>}
          </h3>
          <p className="card-subtitle">
            All reported units normalized to ₹ Lakhs.{missingText}
          </p>
        </div>
      </div>
      <div className="card-body">
        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 16, left: 6, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="shortLabel"
                tick={{ fill: '#475569', fontSize: 11.5 }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#475569', fontSize: 11.5 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `₹${v}`}
                width={58}
              />
              <Tooltip content={<RevenueTooltip useHypothetical={useHypothetical} />} cursor={{ fill: 'rgba(15, 31, 56, 0.04)' }} />
              <ReferenceLine y={0} stroke="#94a3b8" />
              <Bar dataKey="revenueLakhs" name="Revenue (₹ Lakhs)" radius={[4, 4, 0, 0]} maxBarSize={46}>
                {data.map((entry) => {
                  let fill = '#1d4ed8';
                  if (entry.isSuspectedUnitMismatch && !useHypothetical) fill = '#be123c';
                  else if (entry.isHypotheticalAdjusted && useHypothetical) fill = '#7c3aed';
                  else if (entry.isRevised) fill = '#0d9488';
                  return <Cell key={entry.financialYear} fill={fill} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-legend-note">
          <span>
            Colors: <strong>Blue</strong> standard · <strong>Teal</strong> revised filing ·{' '}
            <strong>{useHypothetical ? 'Purple' : 'Rose'}</strong>{' '}
            {useHypothetical ? 'hypothetical unit adjustment' : 'suspected unit mismatch'}
          </span>
          <span>Unit: ₹ Lakhs (Reported)</span>
        </div>
      </div>
    </div>
  );
}
