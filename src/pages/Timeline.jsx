import React, { useMemo, useState } from 'react';
import CompanyTimeline from '../components/CompanyTimeline.jsx';

const CATEGORIES = ['All', 'Corporate', 'Financial', 'Governance', 'Capital', 'Debt', 'Data Gap'];

export default function Timeline({ timelineEvents }) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortOrder, setSortOrder] = useState('asc');

  const filteredEvents = useMemo(() => {
    const base =
      selectedCategory === 'All'
        ? timelineEvents
        : timelineEvents.filter((ev) => ev.category === selectedCategory);
    return sortOrder === 'asc' ? base : [...base].reverse();
  }, [timelineEvents, selectedCategory, sortOrder]);

  return (
    <>
      <div className="card">
        <div className="card-body compact">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div className="chip-group" role="tablist" aria-label="Filter timeline by category">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`filter-chip ${selectedCategory === cat ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="text-muted" style={{ fontSize: 12 }}>
                {filteredEvents.length} events
              </span>
              <select
                className="filter-select"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                aria-label="Sort timeline order"
              >
                <option value="asc">Oldest first (Story order)</option>
                <option value="desc">Newest first</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <CompanyTimeline events={filteredEvents} />
    </>
  );
}
