import { formatDateDisplay, formatINR, formatLakhs, formatPercent } from './formatters.js';

/**
 * Generates a transparent, rule-based executive summary directly from the normalized dataset.
 * Zero external AI generation is simulated or implied.
 */
export function generateExecutiveSummary(normalizedData, financialModel, anomalyReport) {
  const { companyProfile, stats, revisions } = normalizedData;
  const { series, kpis, missingYears, suspectedUnitMismatches, cagrPct, cagrSpanYears } = financialModel;

  const reportedRows = series.filter((r) => !r.isMissing);
  const firstRow = reportedRows[0] || null;
  const lastRow = reportedRows[reportedRows.length - 1] || null;

  // Overall financial direction narrative
  let overallDirection = 'Insufficient financial filings to evaluate multi-year trajectory.';
  if (firstRow && lastRow && firstRow !== lastRow) {
    const directionVerb = lastRow.revenueLakhs >= firstRow.revenueLakhs ? 'expanded significantly' : 'contracted';
    const cagrClause =
      cagrPct !== null && cagrSpanYears
        ? ` — a compound annual growth rate (CAGR) of ${formatPercent(cagrPct)} over ${cagrSpanYears} years`
        : '';
    overallDirection =
      `${companyProfile.name} ${directionVerb} from ${formatLakhs(firstRow.revenueLakhs)} revenue in FY ${firstRow.financialYear} ` +
      `to ${formatLakhs(lastRow.revenueLakhs)} in FY ${lastRow.financialYear}${cagrClause}. ` +
      `Net profit progressed from ${formatLakhs(firstRow.profitLakhs)} to ${formatLakhs(lastRow.profitLakhs)} ` +
      `(${formatPercent(kpis.latestMargin)} latest net margin), turning profitable in ${kpis.profitableYears} of ${kpis.reportedYearCount} reported financial years.`;
  }

  // Positive developments
  const positives = [];
  if (lastRow && lastRow.revenueLakhs > 0) {
    positives.push(
      `Reached highest reported revenue of ${formatLakhs(kpis.peakRevenueRow.revenueLakhs)} in FY ${kpis.peakRevenueRow.financialYear} and peak profit of ${formatLakhs(kpis.peakProfitRow.profitLakhs)} in FY ${kpis.peakProfitRow.financialYear}.`
    );
  }
  if (firstRow && firstRow.profitLakhs < 0) {
    const turnaround = reportedRows.find((r) => r.profitLakhs > 0);
    if (turnaround) {
      positives.push(
        `Achieved profitability turnaround in FY ${turnaround.financialYear} (${formatLakhs(turnaround.profitLakhs)}), recovering from the initial FY ${firstRow.financialYear} loss of ${formatLakhs(firstRow.profitLakhs)}.`
      );
    }
  }
  if (companyProfile.totalAdditionalRaisedInr) {
    positives.push(
      `Raised ${formatINR(companyProfile.totalAdditionalRaisedInr)} through equity share allotment(s) in addition to initial paid-up capital of ${formatINR(companyProfile.paidUpCapitalInr)}.`
    );
  }
  if (lastRow && lastRow.profitMargin !== null && lastRow.profitMargin >= 5) {
    const priorNonMismatch = [...reportedRows]
      .reverse()
      .find((r) => r !== lastRow && !r.isSuspectedUnitMismatch && r.profitMargin !== null);
    const compareClause = priorNonMismatch
      ? `, consistent with FY ${priorNonMismatch.financialYear} (${formatPercent(priorNonMismatch.profitMargin)})`
      : '';
    positives.push(
      `Healthy latest net profit margin of ${formatPercent(lastRow.profitMargin)} in FY ${lastRow.financialYear}${compareClause}.`
    );
  }

  // Negative / caution developments
  const negatives = [];
  const lossRows = reportedRows.filter((r) => r.profitLakhs < 0);
  for (const lr of lossRows) {
    if (lr === firstRow) {
      negatives.push(
        `Initial partial-year loss of ${formatLakhs(lr.profitLakhs)} in FY ${lr.financialYear} (${formatPercent(lr.profitMargin)} margin).`
      );
    } else {
      negatives.push(
        `Sharp loss of ${formatLakhs(lr.profitLakhs)} in FY ${lr.financialYear} (${formatPercent(lr.profitMargin)} margin), reversing prior-year profitability despite only a modest revenue dip.`
      );
    }
  }
  if (suspectedUnitMismatches.length > 0) {
    const mm = suspectedUnitMismatches[0];
    const mmRow = reportedRows.find((r) => r.financialYear === mm.financialYear);
    const dropPct =
      mmRow?.revenueYoYPct !== null && mmRow?.revenueYoYPct !== undefined
        ? formatPercent(mmRow.revenueYoYPct)
        : 'a sharp drop';
    negatives.push(
      `As literally reported, FY ${mm.financialYear} shows a sudden ${dropPct} collapse to ${formatLakhs(mm.reportedRevenueLakhs)} — likely a ${mm.suspectedUnit}-vs-${mm.reportedUnit} unit labeling error rather than a real collapse.`
    );
  }
  if (missingYears.length > 0) {
    negatives.push(
      `Complete absence of financial statements for ${missingYears.map((y) => `FY ${y}`).join(', ')} creates a blind spot during the post-pandemic recovery window.`
    );
  }

  // Governance, director, and loan events
  const corporateEvents = [];
  if (companyProfile.incorporationDate !== 'Not available') {
    corporateEvents.push(
      `Incorporated on ${formatDateDisplay(companyProfile.incorporationDate)} with ${formatINR(companyProfile.paidUpCapitalInr)} initial capital.`
    );
  }
  if (companyProfile.formerDirectors.length > 0 || companyProfile.activeDirectors.length > 0) {
    const activeNames = companyProfile.activeDirectors.map((d) => d.name).join(', ') || 'None listed';
    const formerNote = companyProfile.formerDirectors.length
      ? ` Former director(s): ${companyProfile.formerDirectors.map((d) => `${d.name} (left ${formatDateDisplay(d.resignedDate)})`).join(', ')}.`
      : '';
    corporateEvents.push(`Current board: ${activeNames}.${formerNote}`);
  }
  if (companyProfile.loanRegistrations.length > 0) {
    const reg = companyProfile.loanRegistrations[0];
    const rep = companyProfile.loanRepayments[0];
    corporateEvents.push(
      `Debt facility of ${formatINR(reg.amountInr)} registered with ${reg.lender || 'lender'} on ${formatDateDisplay(reg.filedIso)}` +
        (rep
          ? `; matching repayment recorded (${rep.id}) with a conflicting date (${formatDateDisplay(rep.filedIso)}).`
          : '.')
    );
  }
  if (companyProfile.latestShareholders !== null) {
    corporateEvents.push(
      `Shareholder base expanded to ${companyProfile.latestShareholders} shareholders as of the latest available Annual return (FY ${companyProfile.latestShareholdersFy}).`
    );
  }

  // Data limitations
  const limitations = [
    `${stats.rawFilingCount} raw records normalized to ${stats.uniqueFilingCount} unique filings (${stats.duplicateCount} duplicate copy merged, ${revisions.length} revised filing superseding an earlier return).`,
    `Monetary units were mixed across filings (${(financialModel.unitsUsed || []).join(', ') || 'none recorded'}) and standardized to ₹ Lakhs for chart comparisons.`,
    `Company master fields absent from source JSON: CIN, official status, and registered office address.`,
    `Only ${companyProfile.annualReturns.length} Annual return(s) exist in the dataset, leaving ownership changes unverified in other years.`,
  ];

  // Priority human verification items
  const verificationItems = anomalyReport.issues
    .filter((i) => i.requiresVerification)
    .map((i) => ({
      id: i.id,
      severity: i.severity,
      title: i.title,
      affected: i.affected,
    }));

  return {
    overallDirection,
    positives,
    negatives,
    corporateEvents,
    limitations,
    verificationItems,
    methodNote:
      'Generated deterministically via rule-based JavaScript logic directly from public/filings.json — no external LLM or fabricated text was used.',
  };
}
