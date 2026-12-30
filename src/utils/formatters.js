export const NOT_AVAILABLE = 'Not available';

export function formatINR(amountInRupees, { decimals = 0 } = {}) {
  if (amountInRupees === null || amountInRupees === undefined || Number.isNaN(amountInRupees)) {
    return NOT_AVAILABLE;
  }
  const abs = Math.abs(amountInRupees);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(abs);
  return `${amountInRupees < 0 ? '-' : ''}₹${formatted}`;
}

export function formatLakhs(valueInLakhs, { decimals = 2, showUnit = true } = {}) {
  if (valueInLakhs === null || valueInLakhs === undefined || Number.isNaN(valueInLakhs)) {
    return NOT_AVAILABLE;
  }
  const abs = Math.abs(valueInLakhs);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(abs);
  const sign = valueInLakhs < 0 ? '-' : '';
  return showUnit ? `${sign}₹${formatted} L` : `${sign}₹${formatted}`;
}

export function formatCroresFromLakhs(valueInLakhs, { decimals = 2 } = {}) {
  if (valueInLakhs === null || valueInLakhs === undefined || Number.isNaN(valueInLakhs)) {
    return NOT_AVAILABLE;
  }
  const crores = valueInLakhs / 100;
  const abs = Math.abs(crores);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(abs);
  return `${crores < 0 ? '-' : ''}₹${formatted} Cr`;
}

export function formatCompactIndianFromLakhs(valueInLakhs) {
  if (valueInLakhs === null || valueInLakhs === undefined || Number.isNaN(valueInLakhs)) {
    return NOT_AVAILABLE;
  }
  if (Math.abs(valueInLakhs) >= 100) {
    return `${formatCroresFromLakhs(valueInLakhs, { decimals: 2 })}`;
  }
  return formatLakhs(valueInLakhs, { decimals: 2 });
}

export function formatPercent(value, { decimals = 1, showSign = false } = {}) {
  if (value === null || value === undefined || Number.isNaN(value) || !Number.isFinite(value)) {
    return NOT_AVAILABLE;
  }
  const sign = showSign && value > 0 ? '+' : value < 0 ? '-' : '';
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.abs(value));
  return `${sign}${formatted}%`;
}

export function formatRawFinancial(amount, unit) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return NOT_AVAILABLE;
  }
  const normalizedUnit = String(unit || '').trim().toLowerCase();
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(Number(amount));
  if (!normalizedUnit) return `₹${formatted} (unit missing)`;
  const unitLabel =
    normalizedUnit === 'rupees' || normalizedUnit === 'inr'
      ? 'rupees'
      : normalizedUnit === 'lakhs' || normalizedUnit === 'lakh'
      ? 'lakhs'
      : normalizedUnit === 'crores' || normalizedUnit === 'crore'
      ? 'crores'
      : normalizedUnit;
  return `${formatted} ${unitLabel}`;
}

export function formatDateDisplay(isoDate) {
  if (!isoDate) return NOT_AVAILABLE;
  const parts = String(isoDate).split('-');
  if (parts.length !== 3) return String(isoDate);
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!year || !month || !day) return String(isoDate);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(date.getTime())) return String(isoDate);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function daysBetweenIso(startIso, endIso) {
  if (!startIso || !endIso) return null;
  const s = new Date(`${startIso}T00:00:00Z`);
  const e = new Date(`${endIso}T00:00:00Z`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return null;
  return Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
}

export function parseNumericId(id) {
  if (!id) return null;
  const match = String(id).match(/(\d+)/);
  return match ? Number(match[1]) : null;
}

export function formatFinancialYearShort(fy) {
  if (!fy) return 'N/A';
  const match = String(fy).match(/^(\d{4})-(\d{2})$/);
  if (!match) return String(fy);
  return `FY ${match[1].slice(2)}-${match[2]}`;
}
