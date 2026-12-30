import React from 'react';
import {
  LayoutDashboard,
  TrendingUp,
  Clock,
  ShieldAlert,
  FileSearch,
  X,
  Database,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Company Overview', icon: LayoutDashboard },
  { id: 'financials', label: 'Financials', icon: TrendingUp },
  { id: 'timeline', label: 'Company Timeline', icon: Clock },
  { id: 'quality', label: 'Data Quality & Risks', icon: ShieldAlert },
  { id: 'filings', label: 'Filing Explorer', icon: FileSearch },
];

export default function Sidebar({
  activePage,
  onNavigate,
  isOpen,
  onClose,
  issueCount,
  criticalCount,
  rawFilingCount,
  uniqueFilingCount,
}) {
  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Primary navigation">
        <div className="sidebar-brand">
          <div className="brand-mark-wrap">
            <div className="brand-mark" aria-hidden="true">
              F
            </div>
            <div>
              <div className="brand-title">Company Story</div>
              <div className="brand-subtitle">FileSure Intelligence</div>
            </div>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Analysis Modules</div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => {
                  onNavigate(item.id);
                  onClose();
                }}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={17} />
                <span className="nav-item-label">{item.label}</span>
                {item.id === 'quality' && issueCount > 0 && (
                  <span className={`nav-badge ${criticalCount > 0 ? 'danger' : ''}`}>
                    {issueCount}
                  </span>
                )}
                {item.id === 'filings' && rawFilingCount > 0 && (
                  <span className="nav-badge">{rawFilingCount}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-footer-title">
            <Database size={13} />
            <span>Source of Truth</span>
          </div>
          <div>
            <span className="mono">public/filings.json</span>
          </div>
          <div style={{ marginTop: 4 }}>
            {rawFilingCount} raw records · {uniqueFilingCount} unique
          </div>
        </div>
      </aside>
    </>
  );
}
