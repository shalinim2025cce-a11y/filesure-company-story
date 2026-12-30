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

function ProfitTooltip({ active, payload, useHypothetical }) {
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
          No Accounts filing found for this financial year.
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
          <span
            className="chart-tooltip-dot"
            style={{ background: row.profitLakhs < 0 ? '#be123c' : '#0d9488' }}
          />
          <span>{row.profitLakhs < 0 ? 'Net Loss' : 'Net Profit'}</span>
        </span>
        <span className="chart-tooltip-val">{formatLakhs(row.profitLakhs)}</span>
      </div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-label">Net Margin (Derived)</span>
        <span className="chart-tooltip-val">{formatPercent(row.profitMargin)}</span>
      </div>
      <div className="chart-tooltip-note">
        Original reported: <strong>{formatRawFinancial(row.profitRaw, row.reportedUnit)}</strong>
        {row.isRevised ? ' · Revised filing' : ''}
        {useHypothetical && row.isHypotheticalAdjusted
          ? ' · Hypothetical crore conversion applied'
          : ''}
      </div>
    </div>
  );
}

export default function ProfitChart({ data, useHypothetical = false }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">
            Profit or Loss by Financial Year
            <span className="kpi-tag reported">₹ Lakhs</span>
          </h3>
          <p className="card-subtitle">
            Positive net profit shown in teal; net losses displayed below zero in rose.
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
              <Tooltip content={<ProfitTooltip useHypothetical={useHypothetical} />} cursor={{ fill: 'rgba(15, 31, 56, 0.04)' }} />
              <ReferenceLine y={0} stroke="#64748b" strokeWidth={1.25} />
              <Bar dataKey="profitLakhs" name="Profit / Loss (₹ Lakhs)" radius={[4, 4, 0, 0]} maxBarSize={46}>
                {data.map((entry) => {
                  let fill = '#0d9488';
                  if (entry.profitLakhs < 0) fill = '#be123c';
                  else if (entry.isHypotheticalAdjusted && useHypothetical) fill = '#7c3aed';
                  return <Cell key={entry.financialYear} fill={fill} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-legend-note">
          <span>
            Colors: <strong>Teal</strong> profit · <strong>Rose</strong> loss
            {useHypothetical ? ' · Purple hypothetical adjustment' : ''}
          </span>
          <span>Unit: ₹ Lakhs (Reported)</span>
        </div>
      </div>
    </div>
  );
}
