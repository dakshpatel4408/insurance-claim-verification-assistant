/* ============================================================
   app.js — Shared Foundation
   Auth, Storage CRUD, claimTypeConfig, Validation, Helpers
   ============================================================ */

'use strict';

/* ---------- Auth ------------------------------------------ */
const AUTH_KEY = 'fraud_auth';

function requireAuth() {
  if (sessionStorage.getItem(AUTH_KEY) !== '1') {
    window.location.replace('login.html');
    return false;
  }
  return true;
}

function doLogin(username, password) {
  if (username === 'daksh' && password === 'oriental123') {
    sessionStorage.setItem(AUTH_KEY, '1');
    sessionStorage.setItem('fraud_user', username);
    return true;
  }
  return false;
}

function doLogout() {
  sessionStorage.removeItem(AUTH_KEY);
  sessionStorage.removeItem('fraud_user');
  window.location.replace('login.html');
}

function getLoggedUser() {
  return sessionStorage.getItem('fraud_user') || 'Officer';
}

/* ---------- Storage CRUD ----------------------------------- */
const STORE_KEY = 'fraud_claims';

function getClaims() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || [];
  } catch (e) {
    return [];
  }
}

function saveClaim(claim) {
  const claims = getClaims();
  claims.push(claim);
  localStorage.setItem(STORE_KEY, JSON.stringify(claims));
  return claim;
}

function updateClaim(id, patch) {
  const claims = getClaims();
  const idx = claims.findIndex(c => c.id === id);
  if (idx === -1) return null;
  claims[idx] = { ...claims[idx], ...patch };
  localStorage.setItem(STORE_KEY, JSON.stringify(claims));
  return claims[idx];
}

function getClaimById(id) {
  return getClaims().find(c => c.id === id) || null;
}

function deleteClaim(id) {
  const claims = getClaims().filter(c => c.id !== id);
  localStorage.setItem(STORE_KEY, JSON.stringify(claims));
}

function clearAllClaims() {
  localStorage.removeItem(STORE_KEY);
}

/* ---------- ID & Helpers ----------------------------------- */
function generateId() {
  if (crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2);
}

function formatDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch { return iso; }
}

function formatDateTime(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch { return iso; }
}

function formatCurrency(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN');
}

function daysBetween(dateStr1, dateStr2) {
  const d1 = new Date(dateStr1), d2 = new Date(dateStr2);
  return Math.abs((d2 - d1) / 86400000);
}

/* ---------- claimTypeConfig -------------------------------- */
const claimTypeConfig = {
  health: {
    label: 'Health Claim',
    icon: '🏥',
    requiredFields: ['claimantName', 'dob', 'policyNumber', 'hospitalName', 'admissionDate', 'dischargeDate', 'diagnosisCode', 'claimAmount'],
    documents: [
      { id: 'hd1', name: 'Hospital Discharge Summary', sub: 'Original signed copy from hospital' },
      { id: 'hd2', name: "Doctor's Prescription", sub: 'Treatment prescribed during admission' },
      { id: 'hd3', name: 'Original Bills & Receipts', sub: 'All payment receipts from hospital' },
      { id: 'hd4', name: 'Diagnostic Reports', sub: 'Lab tests, X-rays, scans' },
      { id: 'hd5', name: 'Policy Card Copy', sub: 'Front and back of insurance card' },
      { id: 'hd6', name: 'Claim Form (Duly Signed)', sub: 'Completed claim form with patient signature' },
      { id: 'hd7', name: 'ID Proof of Claimant', sub: 'Aadhaar, PAN, or passport' },
    ],
    riskRules: [
      { label: 'Claim amount exceeds ₹50,000', check: (f) => Number(f.claimAmount) > 50000, score: 20 },
      { label: 'Stay less than 24 hours', check: (f) => f.admissionDate && f.dischargeDate && daysBetween(f.admissionDate, f.dischargeDate) < 1, score: 15 },
      { label: 'Diagnosis code missing or invalid', check: (f) => !f.diagnosisCode || f.diagnosisCode.trim().length < 3, score: 10 },
      { label: 'No supporting documents uploaded', check: (f) => !f.fileName, score: 15 },
    ],
  },

  travel: {
    label: 'Travel Insurance Claim',
    icon: '✈️',
    requiredFields: ['claimantName', 'policyNumber', 'destination', 'travelStart', 'travelEnd', 'tripType', 'tripCost', 'incidentType', 'incidentDate', 'claimAmount'],
    documents: [
      { id: 'td1', name: 'Flight Tickets / Boarding Pass', sub: 'All legs of the journey' },
      { id: 'td2', name: 'Hotel / Accommodation Proof', sub: 'Booking confirmation or invoice' },
      { id: 'td3', name: 'Passport Copy (relevant pages)', sub: 'Photo page + visa/entry stamps' },
      { id: 'td4', name: 'Police Report (for theft/loss)', sub: 'Required if claim involves stolen items' },
      { id: 'td5', name: 'Medical Report (for medical claims)', sub: 'Doctor certificate from treating physician' },
      { id: 'td6', name: 'Cancellation Proof', sub: 'Required for trip cancellation claims' },
      { id: 'td7', name: 'Original Receipts for Expenses', sub: 'All expense receipts to be claimed' },
    ],
    riskRules: [
      { label: 'Claim amount exceeds declared trip cost', check: (f) => Number(f.claimAmount) > Number(f.tripCost || 0), score: 30 },
      { label: 'Incident on last day of travel', check: (f) => f.incidentDate && f.travelEnd && f.incidentDate === f.travelEnd, score: 20 },
      { label: 'No supporting document uploaded', check: (f) => !f.fileName, score: 15 },
      { label: 'Trip duration less than 1 day', check: (f) => f.travelStart && f.travelEnd && daysBetween(f.travelStart, f.travelEnd) < 1, score: 25 },
    ],
  },

  motor: {
    label: 'Motor Insurance Claim',
    icon: '🚗',
    requiredFields: ['claimantName', 'policyNumber', 'vehicleReg', 'incidentDate', 'incidentType', 'incidentLocation', 'claimAmount'],
    documents: [
      { id: 'md1', name: 'FIR / Police Report', sub: 'Mandatory for accident or theft claims' },
      { id: 'md2', name: 'Photographs of Damage', sub: 'Minimum 4 clear photos of the vehicle' },
      { id: 'md3', name: 'Repair Estimate / Invoice', sub: 'From authorised workshop' },
      { id: 'md4', name: 'Registration Certificate (RC)', sub: 'Original RC book copy' },
      { id: 'md5', name: "Driver's Licence", sub: 'Valid at the time of incident' },
      { id: 'md6', name: 'Insurance Policy Copy', sub: 'Current policy document' },
    ],
    riskRules: [
      { label: 'Claim amount unusually high (>₹1 lakh)', check: (f) => Number(f.claimAmount) > 100000, score: 20 },
      { label: 'Incident occurred on weekend', check: (f) => { if (!f.incidentDate) return false; const d = new Date(f.incidentDate).getDay(); return d === 0 || d === 6; }, score: 10 },
      { label: 'No supporting document uploaded', check: (f) => !f.fileName, score: 15 },
    ],
  },
};

/* ---------- Risk Score ------------------------------------- */
function computeRiskScore(claim) {
  const config = claimTypeConfig[claim.type];
  if (!config) return { score: 0, level: 'low', flags: [] };

  let score = 0;
  const flags = [];
  const f = { ...claim.formData, fileName: claim.fileName };

  config.riskRules.forEach(rule => {
    if (rule.check(f)) {
      score += rule.score;
      flags.push(rule.label);
    }
  });

  score = Math.min(100, score);
  const level = score <= 30 ? 'low' : score <= 60 ? 'medium' : 'high';
  return { score, level, flags };
}

/* ---------- Validation ------------------------------------- */
function validateForm(formEl, requiredIds) {
  let valid = true;
  const errors = [];

  requiredIds.forEach(id => {
    const el = formEl.querySelector('#' + id);
    if (!el) return;
    const errEl = formEl.querySelector('#err_' + id);
    const val = el.value.trim();
    const isEmpty = val === '' || (el.type === 'number' && (isNaN(Number(val)) || Number(val) <= 0));

    if (isEmpty) {
      valid = false;
      errors.push(id);
      el.classList.add('error');
      if (errEl) { errEl.classList.add('visible'); }
    } else {
      el.classList.remove('error');
      if (errEl) { errEl.classList.remove('visible'); }
    }
  });

  // Cross-field: end date >= start date
  const startEl = formEl.querySelector('#travelStart') || formEl.querySelector('#admissionDate');
  const endEl   = formEl.querySelector('#travelEnd')   || formEl.querySelector('#dischargeDate');
  const dateErrEl = formEl.querySelector('#err_dates');
  if (startEl && endEl && startEl.value && endEl.value) {
    if (new Date(endEl.value) < new Date(startEl.value)) {
      valid = false;
      endEl.classList.add('error');
      if (dateErrEl) dateErrEl.classList.add('visible');
    } else {
      endEl.classList.remove('error');
      if (dateErrEl) dateErrEl.classList.remove('visible');
    }
  }

  return { valid, errors };
}

/* ---------- Topbar helper ---------------------------------- */
function buildTopbar(activePage) {
  const nav = {
    'index.html':       'Dashboard',
    'risk.html':        'Risk Assessment',
    'health-claim.html':'Health Claim',
    'travel-risk.html': 'Travel Claim',
    'checklist.html':   'Document Checklist',
    'history.html':     'Claim History',
    'claim-status.html':'Status Tracker',
  };

  const links = Object.entries(nav).map(([href, label]) =>
    `<a href="${href}" class="${href === activePage ? 'active' : ''}">${label}</a>`
  ).join('');

  return `
  <div class="topbar">
    <a href="index.html" class="topbar-brand">
      <div class="shield">🛡️</div>
      Risk assessment Detect
    </a>
    <nav class="topbar-nav">${links}</nav>
    <div class="topbar-right">
      <span class="topbar-user">Officer: ${getLoggedUser()}</span>
      <button class="btn btn-outline btn-sm" style="color:#fff;border-color:rgba(255,255,255,.3)" onclick="doLogout()">Logout</button>
    </div>
  </div>`;
}

/* ---------- Status stepper --------------------------------- */
const STATUS_STEPS = ['submitted', 'under_review', 'approved'];

function renderStepper(currentStatus) {
  const isRejected = currentStatus === 'rejected';
  const steps = isRejected
    ? ['submitted', 'under_review', 'rejected']
    : STATUS_STEPS;

  return steps.map((s, i) => {
    const idx = steps.indexOf(currentStatus);
    let cls = '';
    if (i < idx) cls = 'done';
    else if (i === idx) cls = isRejected && s === 'rejected' ? 'rejected active' : 'active';

    const labels = { submitted: 'Submitted', under_review: 'Under Review', approved: 'Approved', rejected: 'Rejected' };
    const nums = { submitted: '1', under_review: '2', approved: '3', rejected: '✕' };

    return `<div class="step ${cls}">
      <div class="step-dot">${i < (isRejected ? steps.indexOf(currentStatus) : steps.indexOf(currentStatus)) ? '✓' : nums[s]}</div>
      <div class="step-label">${labels[s]}</div>
    </div>`;
  }).join('');
}
