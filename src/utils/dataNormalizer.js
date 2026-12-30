import { NOT_AVAILABLE, parseNumericId } from './formatters.js';

/**
 * Conversion factors to convert any supported monetary unit into ₹ Lakhs.
 * Common unit chosen for dashboard comparison: ₹ Lakhs (1 Lakh = 1,00,000 INR; 1 Crore = 100 Lakhs).
 */
export const UNIT_TO_LAKHS = {
  rupee: 1 / 100000,
  rupees: 1 / 100000,
  inr: 1 / 100000,
  lakh: 1,
  lakhs: 1,
  lac: 1,
  lacs: 1,
  crore: 100,
  crores: 100,
  cr: 100,
};

export function normalizeUnit(unit) {
  if (unit === null || unit === undefined || String(unit).trim() === '') {
    return null;
  }
  const key = String(unit).trim().toLowerCase();
  if (key in UNIT_TO_LAKHS) {
    if (key === 'rupee' || key === 'rupees' || key === 'inr') return 'rupees';
    if (key === 'lakh' || key === 'lakhs' || key === 'lac' || key === 'lacs') return 'lakhs';
    return 'crores';
  }
  return `unknown:${key}`;
}

export function toLakhs(amount, unit) {
  if (amount === null || amount === undefined || typeof amount === 'boolean') {
    return null;
  }
  const num = typeof amount === 'number' ? amount : Number(String(amount).replace(/,/g, '').trim());
  if (!Number.isFinite(num)) return null;
  const normUnit = normalizeUnit(unit);
  if (!normUnit || normUnit.startsWith('unknown:')) return null;
  return Number((num * UNIT_TO_LAKHS[normUnit]).toFixed(6));
}

export function toInr(amount) {
  if (amount === null || amount === undefined || typeof amount === 'boolean') return null;
  const num = typeof amount === 'number' ? amount : Number(String(amount).replace(/,/g, '').trim());
  return Number.isFinite(num) ? num : null;
}

/**
 * Parses a date string in YYYY-MM-DD, DD/MM/YYYY, or DD-MM-YYYY format into canonical ISO YYYY-MM-DD.
 * Uses pure calendar validation to avoid timezone shifts.
 */
export function parseFilingDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') {
    return {
      iso: null,
      raw: dateStr ?? null,
      format: 'missing',
      isValid: false,
      isNonStandardFormat: false,
    };
  }

  const trimmed = dateStr.trim();

  // ISO: YYYY-MM-DD
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    const valid = isValidCalendarDate(year, month, day);
    return {
      iso: valid
        ? `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
        : null,
      raw: trimmed,
      format: 'YYYY-MM-DD',
      isValid: valid,
      isNonStandardFormat: false,
    };
  }

  // Indian/UK format: DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    const valid = isValidCalendarDate(year, month, day);
    return {
      iso: valid
        ? `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
        : null,
      raw: trimmed,
      format: trimmed.includes('/') ? 'DD/MM/YYYY' : 'DD-MM-YYYY',
      isValid: valid,
      isNonStandardFormat: true,
    };
  }

  // Last-resort Date fallback (flagged non-standard)
  const fallback = new Date(trimmed);
  if (!Number.isNaN(fallback.getTime())) {
    const year = fallback.getUTCFullYear();
    const month = fallback.getUTCMonth() + 1;
    const day = fallback.getUTCDate();
    return {
      iso: `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      raw: trimmed,
      format: 'other',
      isValid: true,
      isNonStandardFormat: true,
    };
  }

  return {
    iso: null,
    raw: trimmed,
    format: 'invalid',
    isValid: false,
    isNonStandardFormat: true,
  };
}

function isValidCalendarDate(year, month, day) {
  if (year < 1800 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

export function normalizeFinancialYear(fy) {
  if (!fy || typeof fy !== 'string') return null;
  const trimmed = fy.trim();
  const match = trimmed.match(/^(\d{4})-(\d{2,4})$/);
  if (!match) return trimmed;
  const startYear = Number(match[1]);
  const endPart = match[2].length === 4 ? match[2].slice(2) : match[2];
  return `${startYear}-${endPart}`;
}

export function parseFyStartYear(fy) {
  if (!fy) return null;
  const match = String(fy).match(/^(\d{4})/);
  return match ? Number(match[1]) : null;
}

function buildDuplicateSignature(record) {
  return JSON.stringify({
    id: record.id || '',
    form: (record.form || '').toLowerCase(),
    filedIso: record.filedIso || record.filedRaw || '',
    financialYear: record.financialYear || '',
    unit: record.unit || '',
    revenue: record.revenueRaw ?? null,
    profit: record.profitRaw ?? null,
    shareholders: record.shareholders ?? null,
    shares: record.shares ?? null,
    raisedInr: record.raisedInr ?? null,
    amountInr: record.amountInr ?? null,
    lender: record.lender || '',
    name: record.directorName || '',
    note: record.note || '',
  });
}

/**
 * Normalizes the entire raw dataset WITHOUT mutating or discarding any original filing records.
 */
export function normalizeDataset(rawDataset) {
  const rawFilings = Array.isArray(rawDataset?.filings) ? rawDataset.filings : [];
  const datasetNote = rawDataset?.note ? String(rawDataset.note) : null;

  // Step 1: Parse every record safely while preserving original raw JSON
  const records = rawFilings.map((raw, index) => {
    const safeRaw = raw && typeof raw === 'object' ? raw : {};
    const parsedDate = parseFilingDate(safeRaw.filed);
    const normForm = safeRaw.form ? String(safeRaw.form).trim() : 'Unknown';
    const normUnit = normalizeUnit(safeRaw.unit);
    const isAccounts = normForm.toLowerCase() === 'accounts';
    const revenueRaw = isAccounts ? safeRaw.revenue ?? null : null;
    const profitRaw = isAccounts ? safeRaw.profit ?? null : null;
    const revenueLakhs = isAccounts ? toLakhs(safeRaw.revenue, safeRaw.unit) : null;
    const profitLakhs = isAccounts ? toLakhs(safeRaw.profit, safeRaw.unit) : null;
    const noteText = safeRaw.note ? String(safeRaw.note).trim() : null;
    const isMarkedRevised = Boolean(noteText && /revis|amend|restat/i.test(noteText));

    const record = {
      uid: `raw-${index}-${safeRaw.id || 'missing'}`,
      rawIndex: index,
      id: safeRaw.id ? String(safeRaw.id).trim() : null,
      numericId: parseNumericId(safeRaw.id),
      form: normForm,
      filedRaw: parsedDate.raw,
      filedIso: parsedDate.iso,
      dateFormat: parsedDate.format,
      isDateValid: parsedDate.isValid,
      isNonStandardDateFormat: parsedDate.isNonStandardFormat,
      financialYear: normalizeFinancialYear(safeRaw.financial_year),
      fyStartYear: parseFyStartYear(safeRaw.financial_year),
      unitRaw: safeRaw.unit ?? null,
      unit: normUnit,
      revenueRaw,
      profitRaw,
      revenueLakhs,
      profitLakhs,
      capitalInr: toInr(safeRaw.capital_inr),
      raisedInr: toInr(safeRaw.raised_inr),
      amountInr: toInr(safeRaw.amount_inr),
      shares: toInr(safeRaw.shares),
      shareholders: toInr(safeRaw.shareholders),
      lender: safeRaw.lender ? String(safeRaw.lender).trim() : null,
      directorName: safeRaw.name ? String(safeRaw.name).trim() : null,
      directors: Array.isArray(safeRaw.directors)
        ? safeRaw.directors.map((d) => String(d).trim()).filter(Boolean)
        : null,
      note: noteText,
      isMarkedRevised,
      // Populated in steps 2 & 3
      isDuplicate: false,
      duplicateGroupId: null,
      duplicateOfUid: null,
      isSuperseded: false,
      supersededById: null,
      supersededByUid: null,
      supersedesId: null,
      supersedesUid: null,
      usedInFinancials: false,
      rawRecord: safeRaw,
    };

    return record;
  });

  // Step 2: Detect duplicate records (exact semantic match after date normalization).
  // Prefer keeping ISO-formatted record as primary canonical copy if one is ISO and another is non-standard.
  const groups = new Map();
  for (const rec of records) {
    const sig = buildDuplicateSignature(rec);
    if (!groups.has(sig)) groups.set(sig, []);
    groups.get(sig).push(rec);
  }

  const duplicateGroups = [];
  for (const [, group] of groups.entries()) {
    if (group.length > 1) {
      // Sort so canonical ISO-formatted entry comes first
      const sorted = [...group].sort((a, b) => {
        if (a.isNonStandardDateFormat !== b.isNonStandardDateFormat) {
          return a.isNonStandardDateFormat ? 1 : -1;
        }
        return a.rawIndex - b.rawIndex;
      });
      const primary = sorted[0];
      const groupId = `dup-${primary.id || primary.rawIndex}`;
      primary.duplicateGroupId = groupId;
      const duplicates = sorted.slice(1);
      for (const dup of duplicates) {
        dup.isDuplicate = true;
        dup.duplicateGroupId = groupId;
        dup.duplicateOfUid = primary.uid;
      }
      duplicateGroups.push({
        groupId,
        id: primary.id,
        form: primary.form,
        financialYear: primary.financialYear,
        filedIso: primary.filedIso,
        primary,
        duplicates,
        allRecords: sorted,
      });
    }
  }

  // Step 3: Resolve revised / multiple Accounts filings per Financial Year (ignoring duplicate copies)
  const accountsByFy = new Map();
  for (const rec of records) {
    if (rec.form.toLowerCase() === 'accounts' && !rec.isDuplicate && rec.financialYear) {
      if (!accountsByFy.has(rec.financialYear)) accountsByFy.set(rec.financialYear, []);
      accountsByFy.get(rec.financialYear).push(rec);
    }
  }

  const revisions = [];
  const activeAccountsByFy = new Map();

  for (const [fy, fyRecords] of accountsByFy.entries()) {
    if (fyRecords.length === 1) {
      fyRecords[0].usedInFinancials = true;
      activeAccountsByFy.set(fy, fyRecords[0]);
      continue;
    }

    // Multiple non-duplicate Accounts records for the same FY.
    // Prioritize explicitly marked revised filings, then latest filing date, then higher numeric ID.
    const ordered = [...fyRecords].sort((a, b) => {
      if (a.isMarkedRevised !== b.isMarkedRevised) return a.isMarkedRevised ? 1 : -1;
      if (a.filedIso && b.filedIso && a.filedIso !== b.filedIso) {
        return a.filedIso.localeCompare(b.filedIso);
      }
      return (a.numericId ?? a.rawIndex) - (b.numericId ?? b.rawIndex);
    });

    const latest = ordered[ordered.length - 1];
    latest.usedInFinancials = true;
    activeAccountsByFy.set(fy, latest);

    for (let i = 0; i < ordered.length - 1; i++) {
      const older = ordered[i];
      older.isSuperseded = true;
      older.supersededById = latest.id;
      older.supersededByUid = latest.uid;
      if (i === ordered.length - 2) {
        latest.supersedesId = older.id;
        latest.supersedesUid = older.uid;
      }
      revisions.push({
        financialYear: fy,
        original: older,
        revised: latest,
        revenueDeltaLakhs:
          older.revenueLakhs !== null && latest.revenueLakhs !== null
            ? Number((latest.revenueLakhs - older.revenueLakhs).toFixed(4))
            : null,
        profitDeltaLakhs:
          older.profitLakhs !== null && latest.profitLakhs !== null
            ? Number((latest.profitLakhs - older.profitLakhs).toFixed(4))
            : null,
      });
    }
  }

  // Step 4: Build Company Profile strictly from dataset (no invented values!)
  const companyProfile = buildCompanyProfile(rawDataset, records, activeAccountsByFy);

  return {
    datasetNote,
    companyProfile,
    records,
    duplicateGroups,
    revisions,
    activeAccountsByFy,
    stats: {
      rawFilingCount: records.length,
      uniqueFilingCount: records.filter((r) => !r.isDuplicate).length,
      duplicateCount: records.filter((r) => r.isDuplicate).length,
      supersededCount: records.filter((r) => r.isSuperseded).length,
      revisedCount: revisions.length,
    },
  };
}

function buildCompanyProfile(rawDataset, records, activeAccountsByFy) {
  const uniqueRecords = records.filter((r) => !r.isDuplicate);
  const incRecord = uniqueRecords.find((r) => r.form.toLowerCase() === 'incorporation') || null;

  // Build director history chronologically
  const directorEvents = [];
  if (incRecord && Array.isArray(incRecord.directors)) {
    for (const name of incRecord.directors) {
      directorEvents.push({
        name,
        action: 'appointed',
        date: incRecord.filedIso,
        filingId: incRecord.id,
        source: 'Incorporation',
      });
    }
  }

  const otherDirectorRecords = uniqueRecords
    .filter((r) => {
      const f = r.form.toLowerCase();
      return (f === 'director joined' || f === 'director left') && r.directorName;
    })
    .sort((a, b) => (a.filedIso || '').localeCompare(b.filedIso || ''));

  for (const r of otherDirectorRecords) {
    directorEvents.push({
      name: r.directorName,
      action: r.form.toLowerCase() === 'director joined' ? 'appointed' : 'resigned',
      date: r.filedIso,
      filingId: r.id,
      source: r.form,
    });
  }

  const directorMap = new Map();
  for (const ev of directorEvents) {
    if (!directorMap.has(ev.name)) {
      directorMap.set(ev.name, {
        name: ev.name,
        status: 'Active',
        appointedDate: null,
        resignedDate: null,
        events: [],
      });
    }
    const entry = directorMap.get(ev.name);
    entry.events.push(ev);
    if (ev.action === 'appointed') {
      entry.status = 'Active';
      if (!entry.appointedDate) entry.appointedDate = ev.date;
    } else {
      entry.status = 'Former';
      entry.resignedDate = ev.date;
    }
  }

  const allDirectors = Array.from(directorMap.values()).sort((a, b) => {
    if (a.status !== b.status) return a.status === 'Active' ? -1 : 1;
    return (a.appointedDate || '').localeCompare(b.appointedDate || '');
  });

  // Latest shareholder count from Annual return filings
  const annualReturns = uniqueRecords
    .filter((r) => r.form.toLowerCase() === 'annual return' && r.shareholders !== null)
    .sort((a, b) => (a.financialYear || '').localeCompare(b.financialYear || ''));
  const latestAnnualReturn = annualReturns.length ? annualReturns[annualReturns.length - 1] : null;

  // Capital raised from share allotments
  const shareAllotments = uniqueRecords.filter((r) => r.form.toLowerCase() === 'share allotment');
  const totalRaisedInr = shareAllotments.reduce((sum, r) => sum + (r.raisedInr || 0), 0);

  // Loans summary
  const loanRegistrations = uniqueRecords.filter((r) => r.form.toLowerCase() === 'loan registered');
  const loanRepayments = uniqueRecords.filter((r) => r.form.toLowerCase() === 'loan repaid');

  // Latest financial year available
  const fys = Array.from(activeAccountsByFy.keys()).sort();
  const latestFy = fys.length ? fys[fys.length - 1] : null;
  const earliestFy = fys.length ? fys[0] : null;

  // Distinct filing types
  const filingTypes = Array.from(new Set(records.map((r) => r.form))).sort();

  return {
    name: rawDataset?.company ? String(rawDataset.company).trim() : NOT_AVAILABLE,
    cin: rawDataset?.cin ? String(rawDataset.cin).trim() : NOT_AVAILABLE,
    status: rawDataset?.status ? String(rawDataset.status).trim() : NOT_AVAILABLE,
    registeredOffice: rawDataset?.registered_office
      ? String(rawDataset.registered_office).trim()
      : NOT_AVAILABLE,
    incorporationDate: incRecord?.filedIso || NOT_AVAILABLE,
    incorporationFilingId: incRecord?.id || null,
    paidUpCapitalInr: incRecord?.capitalInr ?? null,
    totalAdditionalRaisedInr: shareAllotments.length ? totalRaisedInr : null,
    shareAllotments,
    loanRegistrations,
    loanRepayments,
    directors: allDirectors,
    activeDirectors: allDirectors.filter((d) => d.status === 'Active'),
    formerDirectors: allDirectors.filter((d) => d.status === 'Former'),
    latestShareholders: latestAnnualReturn?.shareholders ?? null,
    latestShareholdersFy: latestAnnualReturn?.financialYear ?? null,
    latestFinancialYear: latestFy,
    earliestFinancialYear: earliestFy,
    annualReturns,
    filingTypes,
    rawFilingCount: records.length,
    uniqueFilingCount: uniqueRecords.length,
  };
}
