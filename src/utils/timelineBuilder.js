import { formatDateDisplay, formatINR, formatLakhs, formatRawFinancial } from './formatters.js';

/**
 * Builds a chronologically sorted timeline of corporate events, including explicit gap
 * markers for missing financial years and clear badges for duplicates, revisions, and conflicts.
 */
export function buildTimeline(normalizedData, financialModel, anomalyReport) {
  const { records } = normalizedData;
  const { missingYears } = financialModel;

  // Map filing ID -> flagged anomaly severities for inline warning indicators
  const filingSeverityMap = new Map();
  for (const issue of anomalyReport.issues) {
    for (const fid of issue.filingIds || []) {
      if (!fid) continue;
      if (!filingSeverityMap.has(fid)) filingSeverityMap.set(fid, []);
      filingSeverityMap.get(fid).push({
        title: issue.title,
        severity: issue.severity,
        id: issue.id,
      });
    }
  }

  const events = [];

  for (const rec of records) {
    // Skip exact duplicate copy on timeline, but annotate the canonical record
    if (rec.isDuplicate) continue;

    const formLower = rec.form.toLowerCase();
    let category = 'Other';
    let title = rec.form;
    let description = '';
    const flags = [];

    if (rec.duplicateGroupId) {
      flags.push({ label: 'Duplicate copy merged', tone: 'warning' });
    }
    if (rec.isNonStandardDateFormat) {
      flags.push({ label: `Date format: ${rec.dateFormat}`, tone: 'neutral' });
    }
    if (rec.isSuperseded) {
      flags.push({ label: `Superseded by ${rec.supersededById}`, tone: 'warning' });
    }
    if (rec.isMarkedRevised || rec.supersedesId) {
      flags.push({ label: 'Revised filing', tone: 'info' });
    }

    const linkedIssues = filingSeverityMap.get(rec.id) || [];
    const hasCritical = linkedIssues.some((i) => i.severity === 'Critical');
    const hasHigh = linkedIssues.some((i) => i.severity === 'High');

    if (hasCritical) {
      flags.push({ label: 'Suspected unit error', tone: 'danger' });
    } else if (hasHigh && formLower === 'loan repaid') {
      flags.push({ label: 'Date conflict', tone: 'danger' });
    }

    if (formLower === 'incorporation') {
      category = 'Corporate';
      title = 'Company Incorporated';
      const dirs = rec.directors?.length ? rec.directors.join(' and ') : 'Directors not listed';
      description = `Incorporated with paid-up capital of ${formatINR(rec.capitalInr)}. Founding directors: ${dirs}.`;
    } else if (formLower === 'accounts') {
      category = 'Financial';
      const prefix = rec.isMarkedRevised ? 'Revised Annual Accounts' : 'Annual Accounts Filed';
      title = `${prefix} (FY ${rec.financialYear || 'N/A'})`;
      const revStr = formatLakhs(rec.revenueLakhs);
      const profStr = formatLakhs(rec.profitLakhs);
      const rawNote =
        rec.unit && rec.unit !== 'lakhs'
          ? ` (reported as ${formatRawFinancial(rec.revenueRaw, rec.unit)} rev / ${formatRawFinancial(rec.profitRaw, rec.unit)} profit)`
          : '';
      description = `Reported revenue of ${revStr} and ${rec.profitLakhs < 0 ? 'net loss' : 'net profit'} of ${profStr}${rawNote}.`;
      if (rec.isSuperseded) {
        description += ` Later replaced by revised filing ${rec.supersededById}.`;
      }
      if (hasCritical) {
        description += ` Flagged for suspected crores-vs-lakhs unit mislabeling — verify original filing.`;
      }
    } else if (formLower === 'annual return') {
      category = 'Governance';
      title = `Annual Return Filed (FY ${rec.financialYear || 'N/A'})`;
      description =
        rec.shareholders !== null
          ? `Declared ${rec.shareholders} shareholder${rec.shareholders === 1 ? '' : 's'} on record.`
          : 'Annual return filed; shareholder count not specified.';
    } else if (formLower === 'share allotment') {
      category = 'Capital';
      title = 'Share Allotment';
      const pricePerShare =
        rec.raisedInr && rec.shares ? ` (~${formatINR(rec.raisedInr / rec.shares)}/share)` : '';
      description = `Allotted ${rec.shares !== null ? rec.shares.toLocaleString('en-IN') : 'N/A'} shares, raising ${formatINR(rec.raisedInr)}${pricePerShare}.`;
    } else if (formLower === 'loan registered') {
      category = 'Debt';
      title = 'Loan Registered';
      description = `Registered secured/reported borrowing of ${formatINR(rec.amountInr)} from ${rec.lender || 'unspecified lender'}.`;
    } else if (formLower === 'loan repaid') {
      category = 'Debt';
      title = 'Loan Repaid';
      description = `Recorded repayment of ${formatINR(rec.amountInr)} to ${rec.lender || 'unspecified lender'}.`;
      if (hasHigh) {
        const conflictIssue = linkedIssues.find((i) => i.severity === 'High');
        const otherId = conflictIssue?.filingIds?.find((fid) => fid !== rec.id);
        const matchReg = otherId ? records.find((r) => r.id === otherId) : null;
        description += matchReg
          ? ` Dated earlier than registration ${matchReg.id} (${formatDateDisplay(matchReg.filedIso)}) — requires date verification.`
          : ` Chronological conflict detected — requires date verification.`;
      }
    } else if (formLower === 'director joined') {
      category = 'Governance';
      title = `Director Appointed: ${rec.directorName || 'Unknown'}`;
      description = `${rec.directorName || 'A director'} joined the board of directors.`;
    } else if (formLower === 'director left') {
      category = 'Governance';
      title = `Director Resigned: ${rec.directorName || 'Unknown'}`;
      description = `${rec.directorName || 'A director'} stepped down from the board.`;
    } else {
      description = `Filing recorded (${rec.form}).`;
    }

    events.push({
      uid: rec.uid,
      dateIso: rec.filedIso,
      dateDisplay: formatDateDisplay(rec.filedIso),
      dateRaw: rec.filedRaw,
      category,
      type: rec.form,
      filingId: rec.id || 'N/A',
      financialYear: rec.financialYear,
      title,
      description,
      flags,
      isGapMarker: false,
      rawRecord: rec.rawRecord,
      record: rec,
    });
  }

  // Insert explicit gap markers for missing financial years
  for (const fy of missingYears) {
    const startYear = Number(fy.slice(0, 4));
    events.push({
      uid: `gap-${fy}`,
      dateIso: `${startYear + 1}-03-31`,
      dateDisplay: `FY ${fy}`,
      dateRaw: null,
      category: 'Data Gap',
      type: 'Missing Filing Year',
      filingId: 'None',
      financialYear: fy,
      title: `No Filings Recorded for FY ${fy}`,
      description: `Both Annual Accounts and Annual Return filings are absent for financial year ${fy}. Confirm whether filings are pending, missing from the source extract, or delayed.`,
      flags: [{ label: 'Missing FY', tone: 'danger' }],
      isGapMarker: true,
      rawRecord: null,
      record: null,
    });
  }

  // Sort chronologically (oldest -> newest)
  events.sort((a, b) => {
    const da = a.dateIso || '9999-99-99';
    const db = b.dateIso || '9999-99-99';
    if (da !== db) return da.localeCompare(db);
    return (a.filingId || '').localeCompare(b.filingId || '');
  });

  return events;
}
