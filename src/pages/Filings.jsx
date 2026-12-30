import React, { useMemo, useState } from 'react';
import { Search, Info } from 'lucide-react';
import FilingTable from '../components/FilingTable.jsx';

export default function Filings({ normalizedData, anomalyReport }) {
  const { records, companyProfile, stats } = normalizedData;

  const [query, setQuery] = useState('');
  const [formFilter, setFormFilter] = useState('All');
  const [fyFilter, setFyFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortOrder, setSortOrder] = useState('asc');

  const fyOptions = useMemo(() => {
    const fys = Array.from(
      new Set(records.map((r) => r.financialYear).filter(Boolean))
    ).sort();
    return ['All', ...fys, 'None (N/A)'];
  }, [records]);

  const flaggedIds = useMemo(() => {
    const map = new Map();
    for (const issue of anomalyReport.issues) {
      for (const fid of issue.filingIds || []) {
        if (!fid) continue;
        if (!map.has(fid)) map.set(fid, []);
        map.get(fid).push(issue.severity);
      }
    }
    return map;
  }, [anomalyReport.issues]);

  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase();

    const list = records.filter((rec) => {
      if (formFilter !== 'All' && rec.form !== formFilter) return false;
      if (fyFilter === 'None (N/A)' && rec.financialYear !== null) return false;
      if (fyFilter !== 'All' && fyFilter !== 'None (N/A)' && rec.financialYear !== fyFilter) {
        return false;
      }
      if (statusFilter === 'Duplicates' && !rec.isDuplicate && !rec.duplicateGroupId) return false;
      if (statusFilter === 'Revised' && !rec.isMarkedRevised && !rec.isSuperseded) return false;
      if (statusFilter === 'Flagged') {
        const severities = flaggedIds.get(rec.id) || [];
        if (!severities.some((s) => s === 'Critical' || s === 'High')) return false;
      }

      if (q) {
        const haystack = [
          rec.id,
          rec.form,
          rec.financialYear,
          rec.filedRaw,
          rec.filedIso,
          rec.lender,
          rec.directorName,
          ...(rec.directors || []),
          rec.note,
          rec.unitRaw,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    list.sort((a, b) => {
      if (sortOrder === 'raw') return a.rawIndex - b.rawIndex;
      const da = a.filedIso || '9999-99-99';
      const db = b.filedIso || '9999-99-99';
      if (da !== db) return sortOrder === 'asc' ? da.localeCompare(db) : db.localeCompare(da);
      return a.rawIndex - b.rawIndex;
    });

    return list;
  }, [records, query, formFilter, fyFilter, statusFilter, sortOrder, flaggedIds]);

  return (
    <>
      <div className="alert-banner info">
        <div className="alert-banner-body">
          <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            All <strong>{stats.rawFilingCount} original filing records</strong> are preserved
            verbatim — including {stats.duplicateCount} duplicate copy and {stats.supersededCount}{' '}
            superseded filing. Click any row to compare normalized values against its unmodified
            source JSON.
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="card">
        <div className="card-body compact">
          <div className="controls-bar">
            <div className="search-input-wrap">
              <Search size={15} className="search-input-icon" />
              <input
                type="text"
                className="search-input"
                placeholder="Search by filing ID, form, director, lender, FY, or note..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search filings"
              />
            </div>

            <select
              className="filter-select"
              value={formFilter}
              onChange={(e) => setFormFilter(e.target.value)}
              aria-label="Filter by form type"
            >
              <option value="All">All form types</option>
              {companyProfile.filingTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>

            <select
              className="filter-select"
              value={fyFilter}
              onChange={(e) => setFyFilter(e.target.value)}
              aria-label="Filter by financial year"
            >
              {fyOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === 'All' ? 'All financial years' : opt === 'None (N/A)' ? 'No FY assigned' : `FY ${opt}`}
                </option>
              ))}
            </select>

            <select
              className="filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="All">All records</option>
              <option value="Duplicates">Duplicates only</option>
              <option value="Revised">Revised & superseded</option>
              <option value="Flagged">High/Critical flagged</option>
            </select>

            <select
              className="filter-select"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              aria-label="Sort filings"
            >
              <option value="asc">Date: Oldest → Newest</option>
              <option value="desc">Date: Newest → Oldest</option>
              <option value="raw">Original JSON order</option>
            </select>
          </div>
          <div style={{ marginTop: 10, fontSize: 12, color: '#64748b' }}>
            Showing <strong>{filteredRecords.length}</strong> of {stats.rawFilingCount} original
            records
          </div>
        </div>
      </div>

      <FilingTable records={filteredRecords} flaggedIds={flaggedIds} />
    </>
  );
}
