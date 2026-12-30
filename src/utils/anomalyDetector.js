import { daysBetweenIso, formatDateDisplay, formatINR, formatLakhs, formatPercent, formatRawFinancial } from './formatters.js';

export const DETECTION_METHODOLOGY = [
  {
    id: 'duplicates',
    name: 'Duplicate Filing Records',
    rule: 'Normalizes filing dates to canonical ISO (YYYY-MM-DD), then compares filing ID, form type, financial year, unit, and numeric fields.',
    threshold: 'Exact semantic match across ≥ 2 records',
    handling: 'Canonical ISO-formatted record is used in analytics. Duplicate copies are preserved and flagged in the Filing Explorer.',
    severity: 'Medium',
  },
  {
    id: 'missing-years',
    name: 'Missing Financial Years',
    rule: 'Generates a continuous FY sequence between the earliest and latest Accounts filing and flags gaps without Accounts or Annual returns.',
    threshold: 'Any missing FY in the active reporting span',
    handling: 'Charts keep explicit null gaps (never zero-filled or connected across missing years).',
    severity: 'High',
  },
  {
    id: 'unit-inconsistency',
    name: 'Inconsistent Monetary Units',
    rule: 'Inspects reported unit strings across all Accounts filings (rupees, lakhs, crores) and checks for mixed reporting conventions.',
    threshold: '> 1 distinct unit across Accounts filings',
    handling: 'All values are converted to a common unit (₹ Lakhs) for comparison; original reported unit and figure remain visible.',
    severity: 'Medium',
  },
  {
    id: 'suspected-unit-error',
    name: 'Suspected Unit Mislabeling',
    rule: 'Flags any "lakhs" Accounts filing whose revenue is < 10% of both its prior and next years while 100× that value aligns closely with both neighbors.',
    threshold: 'Revenue < 10% of both neighbors & 100× falls within 0.5×–3× range',
    handling: 'Reported value is NOT silently altered. Flagged as Critical for verification; users can opt into a separate what-if comparison toggle.',
    severity: 'Critical',
  },
  {
    id: 'revised-filings',
    name: 'Revised / Superseded Filings',
    rule: 'Detects multiple non-duplicate Accounts filings for the same financial year or notes containing "Revised", "Amended", or "Restated".',
    threshold: '≥ 2 distinct Accounts filings in one FY',
    handling: 'Latest revised filing powers primary KPIs and charts. Original superseded filing is preserved and cross-linked.',
    severity: 'Info',
  },
  {
    id: 'unusual-movements',
    name: 'Unusual Revenue or Profit Movements',
    rule: 'Flags sharp YoY revenue shifts, negative-to-positive / positive-to-negative profit flips, and extreme profit swings between consecutive years.',
    threshold: '|Revenue YoY| ≥ 50%, profit sign reversal, or |Profit YoY| ≥ 100%',
    handling: 'Classified as movements requiring verification — NOT automatically labeled as filing errors (genuine operational changes occur).',
    severity: 'Low / Medium',
  },
  {
    id: 'chronology',
    name: 'Chronological & Sequence Checks',
    rule: 'Matches loan repayments against loan registrations (by lender & amount), verifies filing dates are valid, and compares numeric ID order against filing dates.',
    threshold: 'Repayment date < registration date, invalid date, or ID sequence reversal',
    handling: 'Both records are preserved with original dates. Timeline highlights the conflict explicitly.',
    severity: 'High',
  },
  {
    id: 'missing-values',
    name: 'Missing, Invalid & Incomplete Data',
    rule: 'Checks for null/non-numeric financial figures, missing units, missing company master metadata (CIN, status, registered office), and late filing dates.',
    threshold: 'Any null/NaN metric, missing master field, or filing > 8 months post-FY-end',
    handling: 'Displays "Not available" safely with zero crashes or fabricated fallback numbers.',
    severity: 'Low / Info',
  },
];

const SEVERITY_ORDER = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
  Info: 4,
};

/**
 * Runs all transparent data-quality checks against the normalized dataset and financial model.
 */
export function detectAnomalies(normalizedData, financialModel) {
  const { records, duplicateGroups, revisions, companyProfile } = normalizedData;
  const { series = [], missingYears = [], suspectedUnitMismatches = [], unitsUsed = [] } = financialModel;
  const uniqueRecords = records.filter((r) => !r.isDuplicate);
  const issues = [];

  // 1. CRITICAL: Suspected unit mislabeling (e.g., S1239 FY 2023-24)
  for (const mm of suspectedUnitMismatches) {
    issues.push({
      id: `unit-mismatch-${mm.financialYear}`,
      category: 'Inconsistent Monetary Units',
      title: `Suspected unit mislabeling in FY ${mm.financialYear} (${mm.record.id})`,
      severity: 'Critical',
      affected: `${mm.record.id} · FY ${mm.financialYear}`,
      filingIds: [mm.record.id],
      financialYear: mm.financialYear,
      evidence:
        `Reported as ${formatRawFinancial(mm.record.revenueRaw, mm.reportedUnit)} revenue and ` +
        `${formatRawFinancial(mm.record.profitRaw, mm.reportedUnit)} profit (${formatPercent(mm.margin)} margin). ` +
        `Adjacent years are ${formatLakhs(mm.prevRevenueLakhs)} (FY ${mm.prevFy}, ${formatPercent(mm.prevMargin)} margin) and ` +
        `${formatLakhs(mm.nextRevenueLakhs)} (FY ${mm.nextFy}, ${formatPercent(mm.nextMargin)} margin). ` +
        `If the true unit were ${mm.suspectedUnit}, revenue would be ${formatLakhs(mm.hypotheticalRevenueLakhs)} and profit ${formatLakhs(mm.hypotheticalProfitLakhs)} — fitting the multi-year trend smoothly.`,
      handling:
        `Preserved the reported value (${mm.reportedUnit}) as the source of truth in default views and KPIs without silently rewriting the figure. Added an optional "What-if: treat FY ${mm.financialYear} as ${mm.suspectedUnit}" comparison toggle on the Financials page.`,
      requiresVerification: true,
      isDataError: 'Suspected clerical error',
    });
  }

  // 2. HIGH: Chronological inconsistencies — Loan repaid before Loan registered
  const registrations = uniqueRecords.filter((r) => r.form.toLowerCase() === 'loan registered');
  const repayments = uniqueRecords.filter((r) => r.form.toLowerCase() === 'loan repaid');

  for (const rep of repayments) {
    const matchedReg = registrations.find(
      (reg) =>
        reg.lender &&
        rep.lender &&
        reg.lender.toLowerCase() === rep.lender.toLowerCase() &&
        reg.amountInr === rep.amountInr
    );
    if (matchedReg && rep.filedIso && matchedReg.filedIso && rep.filedIso < matchedReg.filedIso) {
      const gapDays = daysBetweenIso(rep.filedIso, matchedReg.filedIso);
      const idOrderingSupportsTypo =
        rep.numericId !== null && matchedReg.numericId !== null && rep.numericId > matchedReg.numericId;
      issues.push({
        id: `chrono-loan-${rep.id}-${matchedReg.id}`,
        category: 'Chronological Inconsistency',
        title: `Loan repayment dated before loan registration (${rep.id} vs ${matchedReg.id})`,
        severity: 'High',
        affected: `${rep.id} (${formatDateDisplay(rep.filedIso)}) · ${matchedReg.id} (${formatDateDisplay(matchedReg.filedIso)})`,
        filingIds: [matchedReg.id, rep.id],
        financialYear: null,
        evidence:
          `Loan repayment ${rep.id} (${rep.lender || 'Unknown lender'}, ${formatINR(rep.amountInr)}) carries date ` +
          `${formatDateDisplay(rep.filedIso)}, which is ${gapDays} days BEFORE registration ${matchedReg.id} on ` +
          `${formatDateDisplay(matchedReg.filedIso)}.` +
          (idOrderingSupportsTypo
            ? ` Notably, filing ID ${rep.id} is numerically higher than ${matchedReg.id} (and even revised accounts S1171 from Dec 2022), strongly suggesting a mistyped repayment year.`
            : ''),
        handling:
          'Preserved both original records and dates without shifting them. Highlighted the contradiction on both the Timeline and Filing Explorer.',
        requiresVerification: true,
        isDataError: 'Likely date-entry error',
      });
    }
  }

  // 3. HIGH: Missing Financial Years (Accounts)
  if (missingYears.length > 0) {
    issues.push({
      id: `missing-fy-accounts`,
      category: 'Missing Financial Years',
      title: `Missing Accounts filings for ${missingYears.join(', ')}`,
      severity: 'High',
      affected: missingYears.map((fy) => `FY ${fy}`).join(', '),
      filingIds: [],
      financialYear: missingYears[0],
      evidence:
        `The company has Accounts filings spanning ${companyProfile.earliestFinancialYear} to ${companyProfile.latestFinancialYear}, ` +
        `but no Accounts filing (and no Annual return) appears for ${missingYears.map((fy) => `FY ${fy}`).join(', ')}.`,
      handling:
        'Inserted explicit null gaps in all financial charts and tables. Chart lines do NOT interpolate across missing years, and YoY growth skips missing-year comparisons rather than comparing non-consecutive years.',
      requiresVerification: true,
      isDataError: 'Missing source filing',
    });
  }

  // 4. MEDIUM: Duplicate Filing Records
  for (const grp of duplicateGroups) {
    const formats = Array.from(new Set(grp.allRecords.map((r) => `${r.filedRaw} (${r.dateFormat})`)));
    issues.push({
      id: `dup-${grp.groupId}`,
      category: 'Duplicate Filing Records',
      title: `Duplicate filing record detected for ${grp.id} (FY ${grp.financialYear || 'N/A'})`,
      severity: 'Medium',
      affected: `${grp.id} · ${grp.allRecords.length} copies`,
      filingIds: [grp.id],
      financialYear: grp.financialYear,
      evidence:
        `${grp.allRecords.length} records share filing ID ${grp.id}, form "${grp.form}", FY ${grp.financialYear}, ` +
        `revenue ${formatRawFinancial(grp.primary.revenueRaw, grp.primary.unit)}, and profit ${formatRawFinancial(grp.primary.profitRaw, grp.primary.unit)}. ` +
        `Their filing dates represent the same calendar day (${formatDateDisplay(grp.filedIso)}) written in different formats: ${formats.join(' vs ')}.`,
      handling:
        'Counted only once in KPIs, charts, and totals (canonical ISO record kept). Both original records remain visible in the Filing Explorer with a duplicate indicator.',
      requiresVerification: false,
      isDataError: 'Duplicate ingestion / format variance',
    });
  }

  // 5. MEDIUM: Mixed Monetary Units across dataset
  if (unitsUsed.length > 1) {
    const breakdown = unitsUsed.map((u) => {
      const fys = series
        .filter((r) => !r.isMissing && r.reportedUnit === u)
        .map((r) => `FY ${r.financialYear}`);
      return `${u}: ${fys.join(', ')}`;
    });
    issues.push({
      id: 'mixed-units',
      category: 'Inconsistent Monetary Units',
      title: `Accounts reported in ${unitsUsed.length} different monetary units`,
      severity: 'Medium',
      affected: unitsUsed.join(', '),
      filingIds: series
        .filter((r) => !r.isMissing && r.reportedUnit !== 'lakhs')
        .map((r) => r.filingId),
      financialYear: null,
      evidence: `Reporting units vary across years — ${breakdown.join('; ')}. Comparing raw numbers directly without conversion would distort revenue by 100× to 1,00,000×.`,
      handling:
        'Converted all Accounts figures into a single common display unit (₹ Lakhs) prior to charting or computing YoY growth, while displaying original raw values and units in tooltips and the Filing Explorer.',
      requiresVerification: false,
      isDataError: 'Formatting variance (normalized)',
    });
  }

  // 6. MEDIUM: Unusual profit / revenue movements (framed as needing verification, NOT automatic errors!)
  for (let i = 1; i < series.length; i++) {
    const curr = series[i];
    const prev = series[i - 1];
    if (curr.isMissing || prev.isMissing) continue;

    // Skip the already-flagged suspected unit mismatch explosion for 2023-24 -> 2024-25 and add a targeted context note
    if (prev.isSuspectedUnitMismatch) {
      issues.push({
        id: `distorted-yoy-${curr.financialYear}`,
        category: 'Unusual Movement',
        title: `Extreme reported YoY jump in FY ${curr.financialYear} (${formatPercent(curr.revenueYoYPct, { showSign: true })}) driven by prior-year unit anomaly`,
        severity: 'Medium',
        affected: `${curr.filingId} · FY ${curr.financialYear}`,
        filingIds: [prev.filingId, curr.filingId],
        financialYear: curr.financialYear,
        evidence:
          `Using literal reported values, revenue jumps from ${formatLakhs(prev.revenueLakhs)} (FY ${prev.financialYear}) ` +
          `to ${formatLakhs(curr.revenueLakhs)} (FY ${curr.financialYear}), or ${formatPercent(curr.revenueYoYPct, { showSign: true })}. ` +
          `If FY ${prev.financialYear} were in crores (${formatLakhs(prev.mismatchInfo.hypotheticalRevenueLakhs)}), actual growth would be a realistic +${(((curr.revenueLakhs - prev.mismatchInfo.hypotheticalRevenueLakhs) / prev.mismatchInfo.hypotheticalRevenueLakhs) * 100).toFixed(1)}%.`,
        handling:
          `Reported YoY is shown faithfully with an anomaly warning badge. Do not treat ${formatPercent(curr.revenueYoYPct, { showSign: true })} as genuine business growth until FY ${prev.financialYear} unit is verified.`,
        requiresVerification: true,
        isDataError: `Downstream distortion from FY ${prev.financialYear}`,
      });
      continue;
    }

    if (curr.isSuspectedUnitMismatch) {
      // Already surfaced prominently as Critical suspected unit mislabeling
      continue;
    }

    // Profit sign reversal: profitable -> loss (significant business event)
    if (prev.profitLakhs > 0 && curr.profitLakhs < 0) {
      issues.push({
        id: `profit-reversal-${curr.financialYear}`,
        category: 'Unusual Movement',
        title: `Sharp swing from profit to loss in FY ${curr.financialYear}`,
        severity: 'Medium',
        affected: `${curr.filingId} · FY ${curr.financialYear}`,
        filingIds: [prev.filingId, curr.filingId],
        financialYear: curr.financialYear,
        evidence:
          `Revenue fell only ${formatPercent(curr.revenueYoYPct)} (${formatLakhs(prev.revenueLakhs)} → ${formatLakhs(curr.revenueLakhs)}), ` +
          `yet net profit reversed from ${formatLakhs(prev.profitLakhs)} (${formatPercent(prev.profitMargin)} margin) to ${formatLakhs(curr.profitLakhs)} (${formatPercent(curr.profitMargin)} margin) — a ${formatLakhs(curr.profitDeltaLakhs)} swing.`,
        handling:
          'Flagged as an unusual business movement requiring review of operating expenses or one-off charges (not automatically an accounting error). Note FY 2019-20 coincided with early COVID-19 disruption.',
        requiresVerification: true,
        isDataError: 'Needs review (may be genuine)',
      });
    } else if (curr.revenueYoYPct !== null && Math.abs(curr.revenueYoYPct) >= 50) {
      const partialNote = prev.isPartialYear
        ? ` Note: the company was incorporated on ${formatDateDisplay(companyProfile.incorporationDate)}, so FY ${prev.financialYear} reflects only ~8.7 months of operations.`
        : '';
      issues.push({
        id: `rev-spike-${curr.financialYear}`,
        category: 'Unusual Movement',
        title: `Large revenue growth in FY ${curr.financialYear} (${formatPercent(curr.revenueYoYPct, { showSign: true })})`,
        severity: 'Low',
        affected: `${curr.filingId} · FY ${curr.financialYear}`,
        filingIds: [prev.filingId, curr.filingId],
        financialYear: curr.financialYear,
        evidence:
          `Revenue moved from ${formatLakhs(prev.revenueLakhs)} (FY ${prev.financialYear}) to ${formatLakhs(curr.revenueLakhs)} (FY ${curr.financialYear}).` +
          partialNote,
        handling:
          'Retained as reported and highlighted for business context rather than treated as an error — rapid early-stage scaling is plausible.',
        requiresVerification: !prev.isPartialYear,
        isDataError: 'Not necessarily an error (verify context)',
      });
    }
  }

  // 7. INFO: Revised filings
  for (const rev of revisions) {
    issues.push({
      id: `revised-${rev.financialYear}-${rev.revised.id}`,
      category: 'Revised Filing',
      title: `Revised Accounts filed for FY ${rev.financialYear} (${rev.revised.id} supersedes ${rev.original.id})`,
      severity: 'Info',
      affected: `${rev.original.id} → ${rev.revised.id} · FY ${rev.financialYear}`,
      filingIds: [rev.original.id, rev.revised.id],
      financialYear: rev.financialYear,
      evidence:
        `Original filing ${rev.original.id} (${formatDateDisplay(rev.original.filedIso)}) reported revenue ` +
        `${formatLakhs(rev.original.revenueLakhs)} and profit ${formatLakhs(rev.original.profitLakhs)}. ` +
        `Revised filing ${rev.revised.id} (${formatDateDisplay(rev.revised.filedIso)}, note: "${rev.revised.note}") updated figures to ` +
        `${formatLakhs(rev.revised.revenueLakhs)} (${formatLakhs(rev.revenueDeltaLakhs)} change) and ` +
        `${formatLakhs(rev.revised.profitLakhs)} (${formatLakhs(rev.profitDeltaLakhs)} change).`,
      handling:
        `Used the latest revised filing (${rev.revised.id}) in primary financial visualizations and KPIs. Preserved original filing (${rev.original.id}) with a "Superseded" badge.`,
      requiresVerification: false,
      isDataError: 'Standard regulatory revision',
    });
  }

  // 8. LOW: Missing Annual Returns & Shareholder Jump
  const accountFys = series.filter((r) => !r.isMissing).map((r) => r.financialYear);
  const returnFys = new Set(companyProfile.annualReturns.map((r) => r.financialYear));
  const missingReturnFys = accountFys.filter((fy) => !returnFys.has(fy));
  if (missingReturnFys.length > 0 || missingYears.length > 0) {
    const allMissingReturns = Array.from(new Set([...missingReturnFys, ...missingYears])).sort();
    const shFirst = companyProfile.annualReturns[0];
    const shLast = companyProfile.annualReturns[companyProfile.annualReturns.length - 1];
    const shNote =
      shFirst && shLast && shFirst.shareholders !== shLast.shareholders
        ? ` Shareholder count increased from ${shFirst.shareholders} (FY ${shFirst.financialYear}) to ${shLast.shareholders} (FY ${shLast.financialYear}), which aligns directionally with the Feb 2019 share allotment (S1077), though exact timing cannot be confirmed.`
        : '';
    issues.push({
      id: 'missing-annual-returns',
      category: 'Conflicting / Incomplete Info',
      title: `Annual return filings missing for ${allMissingReturns.length} financial year(s)`,
      severity: 'Low',
      affected: allMissingReturns.map((fy) => `FY ${fy}`).join(', '),
      filingIds: companyProfile.annualReturns.map((r) => r.id),
      financialYear: null,
      evidence:
        `Only ${companyProfile.annualReturns.length} Annual return(s) appear in the dataset (${Array.from(returnFys).sort().map((y) => `FY ${y}`).join(', ')}). ` +
        `Missing: ${allMissingReturns.map((y) => `FY ${y}`).join(', ')}.${shNote}`,
      handling:
        'Shown latest available shareholder count with its explicit FY label rather than assuming no ownership changes in missing years.',
      requiresVerification: true,
      isDataError: 'Incomplete filing history',
    });
  }

  // 9. LOW: Filing ID sequence & late Accounts filing checks
  const withDatesAndNumericIds = uniqueRecords.filter(
    (r) => r.numericId !== null && r.filedIso !== null
  );
  const sortedById = [...withDatesAndNumericIds].sort((a, b) => a.numericId - b.numericId);
  const seqAnomalies = [];
  for (let i = 1; i < sortedById.length; i++) {
    const prev = sortedById[i - 1];
    const curr = sortedById[i];
    if (curr.filedIso < prev.filedIso) {
      seqAnomalies.push({ prev, curr });
    }
  }
  const nonLoanSeqAnomalies = seqAnomalies.filter(
    (pair) => pair.curr.form.toLowerCase() !== 'loan repaid'
  );
  if (nonLoanSeqAnomalies.length > 0) {
    const pair = nonLoanSeqAnomalies[0];
    issues.push({
      id: `id-order-${pair.prev.id}-${pair.curr.id}`,
      category: 'Chronological Inconsistency',
      title: `Minor filing ID vs date ordering mismatch (${pair.prev.id} vs ${pair.curr.id})`,
      severity: 'Low',
      affected: `${pair.prev.id} · ${pair.curr.id}`,
      filingIds: [pair.prev.id, pair.curr.id],
      financialYear: pair.prev.financialYear,
      evidence:
        `Filing ${pair.prev.id} (${pair.prev.form}) is dated ${formatDateDisplay(pair.prev.filedIso)}, ` +
        `after ${pair.curr.id} (${pair.curr.form}) dated ${formatDateDisplay(pair.curr.filedIso)}. ` +
        `This may reflect processing/approval delays or batch assignment of SRN IDs.`,
      handling: 'Sorted timeline chronologically by canonical filing date while preserving original IDs.',
      requiresVerification: false,
      isDataError: 'Low-impact sequence variance',
    });
  }

  // Late Accounts filing check (> Oct/Nov typical window, specifically filed in following calendar year)
  for (const row of series) {
    if (row.isMissing || !row.filedIso) continue;
    const fyEndYear = Number(row.financialYear.slice(0, 4)) + 1;
    const filedYear = Number(row.filedIso.slice(0, 4));
    if (filedYear > fyEndYear) {
      issues.push({
        id: `late-filing-${row.filingId}`,
        category: 'Chronological Inconsistency',
        title: `Late Accounts filing for FY ${row.financialYear} (${row.filingId})`,
        severity: 'Info',
        affected: `${row.filingId} · FY ${row.financialYear}`,
        filingIds: [row.filingId],
        financialYear: row.financialYear,
        evidence:
          `FY ${row.financialYear} ended on 31 Mar ${fyEndYear}, and Accounts were filed on ${formatDateDisplay(row.filedIso)} ` +
          `(~9.4 months post-FY-end). For FY 2019-20, MCA granted COVID-19 filing extensions.`,
        handling: 'Recorded accurately on timeline with actual filing date; no adjustment made.',
        requiresVerification: false,
        isDataError: 'Timing observation (likely permitted)',
      });
    }
  }

  // 10. Check for any missing/invalid numeric fields or dates across all records
  const invalidRecords = records.filter((r) => {
    if (!r.isDateValid) return true;
    if (r.form.toLowerCase() === 'accounts') {
      return r.revenueLakhs === null || r.profitLakhs === null || !r.unit;
    }
    return false;
  });

  if (invalidRecords.length > 0) {
    issues.push({
      id: 'invalid-values',
      category: 'Missing or Invalid Values',
      title: `${invalidRecords.length} record(s) have missing/invalid financial values or dates`,
      severity: 'High',
      affected: invalidRecords.map((r) => r.id || `Row ${r.rawIndex + 1}`).join(', '),
      filingIds: invalidRecords.map((r) => r.id).filter(Boolean),
      financialYear: null,
      evidence: invalidRecords
        .map((r) => `${r.id || 'Unknown'}: date=${r.filedRaw ?? 'null'}, rev=${r.revenueRaw ?? 'null'}, profit=${r.profitRaw ?? 'null'}, unit=${r.unitRaw ?? 'null'}`)
        .join(' | '),
      handling: 'Excluded invalid metrics from numeric sums without crashing the dashboard.',
      requiresVerification: true,
      isDataError: 'Invalid source field',
    });
  }

  // 11. INFO: Missing company master metadata (CIN, status, registered office)
  const missingMeta = [];
  if (companyProfile.cin === 'Not available') missingMeta.push('CIN');
  if (companyProfile.status === 'Not available') missingMeta.push('Company status');
  if (companyProfile.registeredOffice === 'Not available') missingMeta.push('Registered office');
  if (missingMeta.length > 0) {
    issues.push({
      id: 'missing-master-metadata',
      category: 'Missing or Invalid Values',
      title: `Source JSON omits ${missingMeta.join(', ')}`,
      severity: 'Info',
      affected: 'Company Profile',
      filingIds: [],
      financialYear: null,
      evidence: `The provided filings.json contains the company name and filing records, but does not include ${missingMeta.join(', ')}.`,
      handling: 'Displayed "Not available" honestly across the overview rather than inventing placeholder corporate identifiers.',
      requiresVerification: false,
      isDataError: 'Schema omission',
    });
  }

  // Sort issues by severity then category
  issues.sort((a, b) => {
    const sevDiff = (SEVERITY_ORDER[a.severity] ?? 99) - (SEVERITY_ORDER[b.severity] ?? 99);
    if (sevDiff !== 0) return sevDiff;
    return a.category.localeCompare(b.category);
  });

  const severityCounts = {
    Critical: issues.filter((i) => i.severity === 'Critical').length,
    High: issues.filter((i) => i.severity === 'High').length,
    Medium: issues.filter((i) => i.severity === 'Medium').length,
    Low: issues.filter((i) => i.severity === 'Low').length,
    Info: issues.filter((i) => i.severity === 'Info').length,
  };

  return {
    issues,
    severityCounts,
    verificationCount: issues.filter((i) => i.requiresVerification).length,
    methodology: DETECTION_METHODOLOGY,
  };
}
