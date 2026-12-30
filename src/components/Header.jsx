import React from 'react';
import { Menu, AlertTriangle, FileText } from 'lucide-react';

const PAGE_TITLES = {
  overview: {
    title: 'Company Story — Understand a Company’s Journey',
    subtitle: 'Executive overview, KPIs, and rule-based narrative synthesis',
  },
  financials: {
    title: 'Financial Performance',
    subtitle: 'Normalized year-by-year revenue, profit, margins, and YoY growth (₹ Lakhs)',
  },
  timeline: {
    title: 'Company Timeline',
    subtitle: 'Chronological record of filings, governance changes, loans, and data gaps',
  },
  quality: {
    title: 'Data Quality & Risk Insights',
    subtitle: 'Automated audit of inconsistencies, missing years, duplicates, and unusual movements',
  },
  filings: {
    title: 'Filing Explorer',
    subtitle: 'Search, filter, sort, and inspect normalized & original filing records',
  },
};

export default function Header({
  activePage,
  companyName,
  criticalAndHighCount,
  latestFy,
  onOpenMenu,
  onNavigateQuality,
}) {
  const meta = PAGE_TITLES[activePage] || PAGE_TITLES.overview;

  return (
    <header className="top-header">
      <div className="header-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>
        <div style={{ minWidth: 0 }}>
          <h1 className="header-title">{meta.title}</h1>
          <div className="header-subtitle">
            {companyName ? `${companyName} · ${meta.subtitle}` : meta.subtitle}
          </div>
        </div>
      </div>

      <div className="header-right">
        {latestFy && (
          <div className="header-chip desktop-only">
            <FileText size={13} />
            <span>Latest FY: {latestFy}</span>
          </div>
        )}
        {criticalAndHighCount > 0 && (
          <button
            type="button"
            className="header-chip warning"
            onClick={onNavigateQuality}
            title="View critical and high-severity data quality findings"
          >
            <AlertTriangle size={13} />
            <span>{criticalAndHighCount} High/Critical Alerts</span>
          </button>
        )}
      </div>
    </header>
  );
}
