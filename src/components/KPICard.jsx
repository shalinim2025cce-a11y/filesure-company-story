import React from 'react';

export default function KPICard({
  label,
  value,
  subtext,
  icon: Icon,
  iconTone = 'blue',
  tag,
  tagType = 'reported',
  isNegative = false,
  badge,
  badgeTone = 'neutral',
}) {
  return (
    <div className="kpi-card">
      <div className="kpi-top">
        <span className="kpi-label">{label}</span>
        {Icon && (
          <div className={`kpi-icon-box ${iconTone}`}>
            <Icon size={16} />
          </div>
        )}
      </div>
      <div className={`kpi-value ${isNegative ? 'negative' : ''}`}>{value}</div>
      <div className="kpi-footer">
        {tag && <span className={`kpi-tag ${tagType}`}>{tag}</span>}
        {badge && <span className={`badge ${badgeTone}`}>{badge}</span>}
        {subtext && <span>{subtext}</span>}
      </div>
    </div>
  );
}
