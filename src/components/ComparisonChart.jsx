import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import { formatLakhs, formatPercent } from '../utils/formatters.js';

function ComparisonTooltip({ active, payload }) {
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
          No filing present — line intentionally broken to avoid false interpolation.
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
          <span className="chart-tooltip-dot" style={{ background: '#1d4ed8' }} />
          <span>Revenue</span>
        </span>
        <span className="chart-tooltip-val">{formatLakhs(row.revenueLakhs)}</span>
      </div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-label">
          <span className="chart-tooltip-dot" style={{ background: '#0d9488' }} />
          <span>Profit / Loss</span>
        </span>
        <span className="chart-tooltip-val">{formatLakhs(row.profitLakhs)}</span>
      </div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-label">Net Margin (Derived)</span>
        <span className="chart-tooltip-val">{formatPercent(row.profitMargin)}</span>
      </div>
    </div>
  );
}

export default function ComparisonChart({ data }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">
            Revenue vs. Profit Comparison
            <span className="kpi-tag reported">₹ Lakhs</span>
          </h3>
          <p className="card-subtitle">
            Combined view illustrating scale growth alongside net earnings. Lines break cleanly across missing years (connectNulls disabled).
          </p>
        </div>
      </div>
      <div className="card-body">
        <div className="chart-container tall">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 12, right: 18, left: 6, bottom: 8 }}>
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
              <Tooltip content={<ComparisonTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
              <ReferenceLine y={0} stroke="#94a3b8" />
              <Bar
                dataKey="revenueLakhs"
                name="Revenue (₹ Lakhs)"
                fill="#bfdbfe"
                stroke="#1d4ed8"
                strokeWidth={1}
                radius={[4, 4, 0, 0]}
                maxBarSize={42}
              />
              <Line
                type="monotone"
                dataKey="profitLakhs"
                name="Profit / Loss (₹ Lakhs)"
                stroke="#0d9488"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#0d9488', strokeWidth: 1.5, stroke: '#fff' }}
                activeDot={{ r: 6 }}
                connectNulls={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
