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
import { formatLakhs, formatPercent } from '../utils/formatters.js';

function GrowthTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-title">
        <span>FY {row.financialYear}</span>
        {row.isAnomalySpike && <span className="badge danger">Unit Distortion</span>}
      </div>
      {row.revenueYoYPct === null ? (
        <div className="chart-tooltip-note" style={{ borderTop: 'none', marginTop: 0 }}>
          {row.isMissing
            ? 'Missing financial year.'
            : row.prevYearLabel
            ? `Prior year (FY ${row.prevYearLabel}) has no filing — YoY growth is intentionally skipped.`
            : 'Baseline financial year — no prior year available.'}
        </div>
      ) : (
        <>
          <div className="chart-tooltip-row">
            <span className="chart-tooltip-label">YoY Growth (Derived)</span>
            <span className="chart-tooltip-val">
              {formatPercent(row.revenueYoYPct, { showSign: true })}
            </span>
          </div>
          <div className="chart-tooltip-row">
            <span className="chart-tooltip-label">Revenue Delta</span>
            <span className="chart-tooltip-val">{formatLakhs(row.revenueDeltaLakhs)}</span>
          </div>
          {row.isAnomalySpike && (
            <div className="chart-tooltip-note">
              Distorted extreme % caused by FY {row.prevYearLabel} suspected unit mislabeling. Toggle the what-if comparison above to view normalized trajectory.
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function GrowthChart({ data, useHypothetical = false }) {
  // Check whether an extreme distortion spike (> 1000%) is present in reported mode
  const hasExtremeSpike = data.some((r) => r.revenueYoYPct !== null && Math.abs(r.revenueYoYPct) > 1000);

  const chartData = data.map((r) => ({
    ...r,
    isAnomalySpike: r.revenueYoYPct !== null && Math.abs(r.revenueYoYPct) > 1000,
    // Keep exact value in tooltip; cap plotted bar visually only when > 1000% distortion would flatten all other years
    plottedGrowth:
      r.revenueYoYPct === null
        ? null
        : hasExtremeSpike && !useHypothetical && Math.abs(r.revenueYoYPct) > 500
        ? Math.sign(r.revenueYoYPct) * 500
        : r.revenueYoYPct,
  }));

  const spikeRow = chartData.find((r) => r.isAnomalySpike);
  const missingLabels = data
    .filter((d) => d.isMissing)
    .map((d) => `FY ${d.financialYear}`);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">
            Year-over-Year Revenue Growth
            <span className="kpi-tag derived">Derived %</span>
          </h3>
          <p className="card-subtitle">
            Computed only between consecutive reported years
            {missingLabels.length > 0 ? ` (skips ${missingLabels.join(', ')} boundaries).` : '.'}
          </p>
        </div>
      </div>
      <div className="card-body">
        <div className="chart-container tall">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 12, right: 16, left: 6, bottom: 8 }}>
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
                tickFormatter={(v) => `${v}%`}
                width={58}
              />
              <Tooltip content={<GrowthTooltip />} cursor={{ fill: 'rgba(15, 31, 56, 0.04)' }} />
              <ReferenceLine y={0} stroke="#64748b" strokeWidth={1.25} />
              <Bar dataKey="plottedGrowth" name="YoY Revenue Growth (%)" radius={[4, 4, 0, 0]} maxBarSize={42}>
                {chartData.map((entry) => {
                  let fill = '#1d4ed8';
                  if (entry.isAnomalySpike && !useHypothetical) fill = '#be123c';
                  else if (entry.revenueYoYPct !== null && entry.revenueYoYPct < 0) fill = '#ea580c';
                  else if (entry.isHypotheticalAdjusted && useHypothetical) fill = '#7c3aed';
                  return <Cell key={entry.financialYear} fill={fill} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        {hasExtremeSpike && !useHypothetical && spikeRow && (
          <div className="chart-legend-note" style={{ color: '#be123c' }}>
            <span>
              <strong>Scale note:</strong> Extreme reported FY {spikeRow.financialYear} spike ({formatPercent(spikeRow.revenueYoYPct, { showSign: true })}) visually capped at {spikeRow.revenueYoYPct >= 0 ? '+500%' : '-500%'} so other years remain legible. Hover bar for exact reported value.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
