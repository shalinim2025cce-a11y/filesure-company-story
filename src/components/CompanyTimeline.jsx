import React from 'react';
import { Calendar, AlertCircle } from 'lucide-react';

export default function CompanyTimeline({ events }) {
  if (!events || events.length === 0) {
    return (
      <div className="card">
        <div className="card-body">
          <p className="text-muted">No timeline events match your selected filters.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="timeline-list">
      {events.map((ev) => {
        const dotClass =
          ev.isGapMarker
            ? 'gap'
            : ev.category === 'Financial'
            ? 'financial'
            : ev.category === 'Governance'
            ? 'governance'
            : ev.category === 'Debt'
            ? 'debt'
            : ev.category === 'Capital'
            ? 'capital'
            : 'corporate';

        return (
          <div className="timeline-item" key={ev.uid}>
            <div className={`timeline-dot ${dotClass}`} aria-hidden="true" />
            <div className={`timeline-card ${ev.isGapMarker ? 'gap' : ''}`}>
              <div className="timeline-card-top">
                <div>
                  <div className="timeline-title">
                    {ev.isGapMarker && (
                      <AlertCircle
                        size={14}
                        style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6, color: '#be123c' }}
                      />
                    )}
                    {ev.title}
                  </div>
                  <div className="timeline-meta">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Calendar size={12} />
                      {ev.dateDisplay}
                    </span>
                    <span>·</span>
                    <span>{ev.type}</span>
                    {ev.filingId && ev.filingId !== 'None' && (
                      <>
                        <span>·</span>
                        <span className="mono">Ref: {ev.filingId}</span>
                      </>
                    )}
                  </div>
                </div>
                <span className={`badge ${ev.isGapMarker ? 'danger' : 'neutral'}`}>
                  {ev.category}
                </span>
              </div>
              <p className="timeline-desc">{ev.description}</p>
              {ev.flags && ev.flags.length > 0 && (
                <div className="timeline-flags">
                  {ev.flags.map((flag, idx) => (
                    <span key={idx} className={`badge ${flag.tone}`}>
                      {flag.label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
