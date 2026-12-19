import fs from 'fs';
import crypto from 'crypto';
import { extractSkills } from './skills.js';

// ---------- text extraction (needs pdf-parse / mammoth, loaded lazily so pure-logic tests run anywhere)
export async function extractText(filePath, mimeType) {
  if (mimeType === 'application/pdf') {
    const pdfParse = (await import('pdf-parse/lib/pdf-parse.js')).default;
    const data = await pdfParse(fs.readFileSync(filePath));
    return data.text || '';
  }
  const mammoth = (await import('mammoth')).default;
  const { value } = await mammoth.extractRawText({ path: filePath });
  return value || '';
}

export const normalizeText = (t) => String(t || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
export const hashText = (t) => crypto.createHash('sha256').update(normalizeText(t).toLowerCase().replace(/\s+/g, ' ')).digest('hex');

// ---------- field extraction
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_RE = /\+?\d[\d\s().-]{8,17}\d/g;

export function extractPhone(text) {
  for (const m of text.match(PHONE_RE) || []) {
    const digits = m.replace(/\D/g, '');
    const looksLikeYears = /^(?:19|20)\d{2}\D+(?:19|20)\d{2}$/.test(m.trim());
    if (digits.length >= 10 && digits.length <= 13 && !looksLikeYears) return m.trim();
  }
  return undefined;
}

const DEGREES = [
  [/\b(ph\.?d|doctorate)\b/i, 'PhD'],
  [/\b(m\.?\s?tech|master of technology)\b/i, 'M.Tech'],
  [/\b(m\.?\s?sc|master of science)\b/i, 'M.Sc'],
  [/\b(mba|master of business administration)\b/i, 'MBA'],
  [/\b(mca|master of computer applications)\b/i, 'MCA'],
  [/\b(m\.?\s?e\.?|master'?s?)\b(?=\s+(in|of|degree))/i, 'Masters'],
  [/\b(b\.?\s?tech|bachelor of technology)\b/i, 'B.Tech'],
  [/\b(b\.?\s?e\.?)\b(?=\s*[-–(,]|\s+in\b)/, 'B.E'],
  [/\b(b\.?\s?sc|bachelor of science)\b/i, 'B.Sc'],
  [/\b(bca|bachelor of computer applications)\b/i, 'BCA'],
  [/\b(b\.?\s?com|bachelor of commerce)\b/i, 'B.Com'],
  [/\b(bachelor'?s?)\b/i, 'Bachelors'],
  [/\b(diploma)\b/i, 'Diploma'],
];
export const DEGREE_LEVEL = { PhD: 4, 'M.Tech': 3, 'M.Sc': 3, MBA: 3, MCA: 3, Masters: 3, 'B.Tech': 2, 'B.E': 2, 'B.Sc': 2, BCA: 2, 'B.Com': 2, Bachelors: 2, Diploma: 1 };

export function extractEducation(text) {
  const out = [];
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    if (line.length > 200) continue;
    for (const [re, label] of DEGREES) {
      if (re.test(line)) {
        const year = (line.match(/\b(19|20)\d{2}\b/g) || []).pop();
        const inst = (line.match(/(?:university|institute|college|school)[^,|\n]*/i) || [])[0];
        if (!out.some((e) => e.degree === label)) out.push({ degree: label, institution: inst?.trim(), year });
        break;
      }
    }
  }
  return out;
}

const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
const DATE = '(?:(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?,?\\s+)?((?:19|20)\\d{2})';
const RANGE_RE = new RegExp(`${DATE}\\s*(?:-|–|—|to)\\s*(?:${DATE}|(present|current|now|till date|ongoing))`, 'gi');

// Estimate years of experience: explicit statement wins; otherwise merge date ranges (no double counting).
export function estimateExperienceYears(text, now = new Date()) {
  const explicit = [...text.matchAll(/(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:years?|yrs?)(?:\s+of)?\s+(?:professional\s+|total\s+|work\s+|industry\s+)?experience/gi)]
    .map((m) => parseFloat(m[1])).filter((n) => n > 0 && n < 50);
  const intervals = [];
  for (const m of text.matchAll(RANGE_RE)) {
    const start = new Date(Number(m[2]), m[1] ? MONTHS[m[1].toLowerCase().slice(0, 3)] : 0, 1);
    let end;
    if (m[5]) end = new Date(now);
    else end = new Date(Number(m[4]), m[3] ? MONTHS[m[3].toLowerCase().slice(0, 3)] : 11, 28);
    if (end > now) end = new Date(now);
    if (end > start && end - start < 45 * 365 * 864e5) intervals.push([start.getTime(), end.getTime()]);
  }
  intervals.sort((a, b) => a[0] - b[0]);
  let total = 0; let cur = null;
  for (const [s, e] of intervals) {
    if (!cur) cur = [s, e];
    else if (s <= cur[1]) cur[1] = Math.max(cur[1], e);
    else { total += cur[1] - cur[0]; cur = [s, e]; }
  }
  if (cur) total += cur[1] - cur[0];
  const fromDates = Math.round((total / (365.25 * 864e5)) * 10) / 10;
  if (explicit.length) return Math.max(...explicit);
  return fromDates;
}

export function guessName(text, email) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 6);
  for (const l of lines) {
    if (/@|\d|http|resume|curriculum|vitae/i.test(l)) continue;
    if (/^[A-Za-z][A-Za-z.'-]+(\s+[A-Za-z][A-Za-z.'-]+){1,3}$/.test(l) && l.length <= 40) return l;
  }
  return email ? email.split('@')[0] : undefined;
}

export function parseResumeText(rawText, now = new Date()) {
  const text = normalizeText(rawText);
  const email = (text.match(EMAIL_RE) || [])[0];
  return {
    name: guessName(text, email),
    email: email?.toLowerCase(),
    phone: extractPhone(text),
    skills: extractSkills(text),
    education: extractEducation(text),
    experienceYears: estimateExperienceYears(text, now),
    wordCount: text ? text.split(/\s+/).length : 0,
  };
}
