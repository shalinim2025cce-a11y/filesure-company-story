/**
 * Builds the continuous Financial Year series and derives financial metrics.
 *
 * Key integrity guarantees:
 * - Converts rupees/lakhs/crores into a single common unit: ₹ Lakhs.
 * - Never invents data for missing financial years (explicit null values for gaps).
 * - Never mutates reported filing values.
 * - Separately detects suspected unit mislabeling (e.g., an isolated ~100x drop that snaps
 *   back to trend while maintaining an identical profit margin) and exposes an optional
 *   hypothetical series strictly for comparison when toggled by the user.
 */

export function generateFyRange(startFy, endFy) {
  const startMatch = String(startFy || '').match(/^(\d{4})/);
  const endMatch = String(endFy || '').match(/^(\d{4})/);
  if (!startMatch || !endMatch) return [];
  const start = Number(startMatch[1]);
  const end = Number(endMatch[1]);
  if (end < start) return [];
  const range = [];
  for (let y = start; y <= end; y++) {
    range.push(`${y}-${String(y + 1).slice(2)}`);
  }
  return range;
}

/**
 * Computes transparent YoY growth percentages and profit margins for a financial year series.
 */
function enrichSeries(baseRows, { revenueKey = 'revenueLakhs', profitKey = 'profitLakhs' } = {}) {
  return baseRows.map((row, index) => {
    const rev = row[revenueKey];
    const prof = row[profitKey];
    const profitMargin =
      rev !== null && rev !== undefined && rev !== 0 && prof !== null && prof !== undefined
        ? Number(((prof / rev) * 100).toFixed(2))
        : null;

    // Look strictly at the immediately preceding financial year (do NOT jump across missing years!).
    const prev = index > 0 ? baseRows[index - 1] : null;
    const prevRev = prev ? prev[revenueKey] : null;
    const prevProf = prev ? prev[profitKey] : null;

    let revenueYoYPct = null;
    let revenueDeltaLakhs = null;
    if (rev !== null && prevRev !== null && prevRev !== 0) {
      revenueDeltaLakhs = Number((rev - prevRev).toFixed(2));
      revenueYoYPct = Number((((rev - prevRev) / Math.abs(prevRev)) * 100).toFixed(1));
    }

    let profitYoYPct = null;
    let profitDeltaLakhs = null;
    if (prof !== null && prevProf !== null) {
      profitDeltaLakhs = Number((prof - prevProf).toFixed(2));
      if (prevProf !== 0) {
        profitYoYPct = Number((((prof - prevProf) / Math.abs(prevProf)) * 100).toFixed(1));
      }
    }

    return {
      ...row,
      profitMargin,
      revenueDeltaLakhs,
      revenueYoYPct,
      profitDeltaLakhs,
      profitYoYPct,
      hasPrevYearData: prev !== null && !prev.isMissing,
      prevYearLabel: prev?.financialYear || null,
    };
  });
}

/**
 * Detects isolated ~100x downward scale outliers in "lakhs" filings that sit between
 * much larger neighboring years — classic indicator of a crores-vs-lakhs unit label typo.
 * Does NOT alter reported numbers; only tags records as suspected unit mismatches.
 */
export function detectSuspectedUnitMismatches(activeAccountsByFy) {
  const sortedFys = Array.from(activeAccountsByFy.keys()).sort();
  const mismatches = [];

  for (let i = 0; i < sortedFys.length; i++) {
    const fy = sortedFys[i];
    const rec = activeAccountsByFy.get(fy);
    if (!rec || rec.unit !== 'lakhs' || rec.revenueLakhs === null || rec.revenueLakhs <= 0) {
      continue;
    }

    const prevFy = i > 0 ? sortedFys[i - 1] : null;
    const nextFy = i < sortedFys.length - 1 ? sortedFys[i + 1] : null;
    const prevRec = prevFy ? activeAccountsByFy.get(prevFy) : null;
    const nextRec = nextFy ? activeAccountsByFy.get(nextFy) : null;

    const revAsLakhs = rec.revenueLakhs;
    const revIfCrores = revAsLakhs * 100;

    // Check against neighbors: is literal value < 10% of both neighbors while 100x falls between/near them?
    const prevOk =
      prevRec && prevRec.revenueLakhs > 0 && revAsLakhs < prevRec.revenueLakhs * 0.1;
    const nextOk =
      nextRec && nextRec.revenueLakhs > 0 && revAsLakhs < nextRec.revenueLakhs * 0.1;

    if (prevOk && nextOk) {
      const scaledFitsPrev = revIfCrores >= prevRec.revenueLakhs * 0.5 && revIfCrores <= prevRec.revenueLakhs * 3;
      const scaledFitsNext = revIfCrores >= nextRec.revenueLakhs * 0.33 && revIfCrores <= nextRec.revenueLakhs * 2;
      if (scaledFitsPrev && scaledFitsNext) {
        const margin =
          rec.profitLakhs !== null ? Number(((rec.profitLakhs / rec.revenueLakhs) * 100).toFixed(2)) : null;
        const prevMargin =
          prevRec.profitLakhs !== null && prevRec.revenueLakhs
            ? Number(((prevRec.profitLakhs / prevRec.revenueLakhs) * 100).toFixed(2))
            : null;
        const nextMargin =
          nextRec.profitLakhs !== null && nextRec.revenueLakhs
            ? Number(((nextRec.profitLakhs / nextRec.revenueLakhs) * 100).toFixed(2))
            : null;

        mismatches.push({
          financialYear: fy,
          record: rec,
          reportedUnit: rec.unit,
          suspectedUnit: 'crores',
          reportedRevenueLakhs: rec.revenueLakhs,
          reportedProfitLakhs: rec.profitLakhs,
          hypotheticalRevenueLakhs: Number(revIfCrores.toFixed(2)),
          hypotheticalProfitLakhs:
            rec.profitLakhs !== null ? Number((rec.profitLakhs * 100).toFixed(2)) : null,
          prevFy,
          prevRevenueLakhs: prevRec.revenueLakhs,
          nextFy,
          nextRevenueLakhs: nextRec.revenueLakhs,
          margin,
          prevMargin,
          nextMargin,
        });
      }
    }
  }

  return mismatches;
}

export function buildFinancialModel(normalizedData) {
  const { activeAccountsByFy, companyProfile } = normalizedData;
  const reportedFys = Array.from(activeAccountsByFy.keys()).sort();

  if (reportedFys.length === 0) {
    return {
      unitLabel: '₹ Lakhs',
      unitsUsed: [],
      series: [],
      hypotheticalSeries: [],
      missingYears: [],
      suspectedUnitMismatches: [],
      kpis: {
        latestFy: null,
        latestRevenueLakhs: null,
        latestProfitLakhs: null,
        latestMargin: null,
        latestRevenueYoYPct: null,
        latestRevenueYoYNote: null,
        latestProfitYoYPct: null,
        priorFyLabel: null,
        cumulativeRevenueLakhs: null,
        cumulativeProfitLakhs: null,
        reportedYearCount: 0,
        expectedYearCount: 0,
        profitableYears: 0,
        lossYears: 0,
      },
      hypotheticalKpis: null,
      cagrPct: null,
      cagrSpanYears: null,
    };
  }

  const allFys = generateFyRange(reportedFys[0], reportedFys[reportedFys.length - 1]);
  const missingYears = allFys.filter((fy) => !activeAccountsByFy.has(fy));
  const suspectedUnitMismatches = detectSuspectedUnitMismatches(activeAccountsByFy);
  const mismatchByFy = new Map(suspectedUnitMismatches.map((m) => [m.financialYear, m]));

  // Incorporation date for partial first-year context
  const incDate =
    companyProfile.incorporationDate && companyProfile.incorporationDate !== 'Not available'
      ? companyProfile.incorporationDate
      : null;

  const baseReportedRows = allFys.map((fy) => {
    const rec = activeAccountsByFy.get(fy);
    if (!rec) {
      return {
        financialYear: fy,
        shortLabel: `FY ${fy.slice(2)}`,
        isMissing: true,
        revenueLakhs: null,
        profitLakhs: null,
        reportedUnit: null,
        revenueRaw: null,
        profitRaw: null,
        filingId: null,
        filedIso: null,
        isRevised: false,
        supersedesId: null,
        isSuspectedUnitMismatch: false,
        isPartialYear: false,
        record: null,
      };
    }

    const isPartialYear = Boolean(
      incDate && fy === reportedFys[0] && incDate > `${fy.slice(0, 4)}-04-01`
    );

    return {
      financialYear: fy,
      shortLabel: `FY ${fy.slice(2)}`,
      isMissing: false,
      revenueLakhs: rec.revenueLakhs !== null ? Number(rec.revenueLakhs.toFixed(2)) : null,
      profitLakhs: rec.profitLakhs !== null ? Number(rec.profitLakhs.toFixed(2)) : null,
      reportedUnit: rec.unit,
      revenueRaw: rec.revenueRaw,
      profitRaw: rec.profitRaw,
      filingId: rec.id,
      filedIso: rec.filedIso,
      isRevised: Boolean(rec.isMarkedRevised || rec.supersedesId),
      supersedesId: rec.supersedesId,
      isSuspectedUnitMismatch: mismatchByFy.has(fy),
      mismatchInfo: mismatchByFy.get(fy) || null,
      isPartialYear,
      record: rec,
    };
  });

  const series = enrichSeries(baseReportedRows);

  // Build parallel hypothetical series ONLY for what-if comparison toggle (never default!)
  const baseHypotheticalRows = baseReportedRows.map((row) => {
    const mm = mismatchByFy.get(row.financialYear);
    if (!mm) {
      return {
        ...row,
        isHypotheticalAdjusted: false,
      };
    }
    return {
      ...row,
      revenueLakhs: mm.hypotheticalRevenueLakhs,
      profitLakhs: mm.hypotheticalProfitLakhs,
      isHypotheticalAdjusted: true,
    };
  });
  const hypotheticalSeries = enrichSeries(baseHypotheticalRows);

  // KPI calculations from strictly reported (normalized) values
  const latestRow = series[series.length - 1];
  const reportedRows = series.filter((r) => !r.isMissing);
  const cumulativeRevenueLakhs = reportedRows.reduce(
    (sum, r) => sum + (r.revenueLakhs ?? 0),
    0
  );
  const cumulativeProfitLakhs = reportedRows.reduce((sum, r) => sum + (r.profitLakhs ?? 0), 0);
  const profitableYears = reportedRows.filter((r) => (r.profitLakhs ?? 0) > 0).length;
  const lossYears = reportedRows.filter((r) => (r.profitLakhs ?? 0) < 0).length;

  const priorRow = series.length > 1 ? series[series.length - 2] : null;
  const latestRevenueYoYNote = priorRow?.isSuspectedUnitMismatch
    ? `Prior year (${priorRow.financialYear}) flagged for suspected unit mismatch`
    : priorRow?.isMissing
    ? `Prior year (${priorRow.financialYear}) missing`
    : null;

  // Hypothetical latest KPIs (if user toggles crores interpretation)
  const hypLatestRow = hypotheticalSeries[hypotheticalSeries.length - 1];
  const hypotheticalKpis =
    suspectedUnitMismatches.length > 0
      ? {
          latestRevenueYoYPct: hypLatestRow.revenueYoYPct,
          latestProfitYoYPct: hypLatestRow.profitYoYPct,
          cumulativeRevenueLakhs: Number(
            hypotheticalSeries
              .filter((r) => !r.isMissing)
              .reduce((sum, r) => sum + (r.revenueLakhs ?? 0), 0)
              .toFixed(2)
          ),
          cumulativeProfitLakhs: Number(
            hypotheticalSeries
              .filter((r) => !r.isMissing)
              .reduce((sum, r) => sum + (r.profitLakhs ?? 0), 0)
              .toFixed(2)
          ),
        }
      : null;

  // Multi-year CAGR from earliest positive reported revenue to latest positive reported revenue
  let cagrPct = null;
  let cagrSpanYears = null;
  const firstPositive = reportedRows.find((r) => r.revenueLakhs !== null && r.revenueLakhs > 0);
  if (
    firstPositive &&
    latestRow &&
    latestRow.revenueLakhs > 0 &&
    firstPositive.financialYear !== latestRow.financialYear
  ) {
    const startYear = Number(firstPositive.financialYear.slice(0, 4));
    const endYear = Number(latestRow.financialYear.slice(0, 4));
    const span = endYear - startYear;
    if (span > 0) {
      cagrSpanYears = span;
      cagrPct = Number(
        ((Math.pow(latestRow.revenueLakhs / firstPositive.revenueLakhs, 1 / span) - 1) * 100).toFixed(1)
      );
    }
  }

  // Distinct units used across Accounts filings
  const unitsUsed = Array.from(
    new Set(reportedRows.map((r) => r.reportedUnit).filter(Boolean))
  );

  return {
    unitLabel: '₹ Lakhs',
    unitsUsed,
    series,
    hypotheticalSeries,
    missingYears,
    suspectedUnitMismatches,
    kpis: {
      latestFy: latestRow?.financialYear || null,
      latestRevenueLakhs: latestRow?.revenueLakhs ?? null,
      latestProfitLakhs: latestRow?.profitLakhs ?? null,
      latestMargin: latestRow?.profitMargin ?? null,
      latestRevenueYoYPct: latestRow?.revenueYoYPct ?? null,
      latestRevenueYoYNote,
      latestProfitYoYPct: latestRow?.profitYoYPct ?? null,
      priorFyLabel: latestRow?.prevYearLabel || null,
      cumulativeRevenueLakhs: Number(cumulativeRevenueLakhs.toFixed(2)),
      cumulativeProfitLakhs: Number(cumulativeProfitLakhs.toFixed(2)),
      reportedYearCount: reportedRows.length,
      expectedYearCount: allFys.length,
      profitableYears,
      lossYears,
      peakRevenueRow: reportedRows.reduce(
        (best, r) => (!best || (r.revenueLakhs ?? -Infinity) > (best.revenueLakhs ?? -Infinity) ? r : best),
        null
      ),
      peakProfitRow: reportedRows.reduce(
        (best, r) => (!best || (r.profitLakhs ?? -Infinity) > (best.profitLakhs ?? -Infinity) ? r : best),
        null
      ),
      worstProfitRow: reportedRows.reduce(
        (worst, r) => (!worst || (r.profitLakhs ?? Infinity) < (worst.profitLakhs ?? Infinity) ? r : worst),
        null
      ),
    },
    hypotheticalKpis,
    cagrPct,
    cagrSpanYears,
  };
}
