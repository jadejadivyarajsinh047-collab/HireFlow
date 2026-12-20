import { z } from 'zod';

const blankToUndefined = (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v);

// External meeting link (Zoom, Google Meet, Teams...). https only, so it is safe to open from a button.
const isHttps = (u) => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };
const meetingLink = z.preprocess(blankToUndefined, z.string().trim().max(300)
  .refine(isHttps, 'Enter a valid meeting link starting with https://').optional());
const location = z.preprocess(blankToUndefined, z.string().trim().max(200).optional());
const future = z.coerce.date().refine((d) => d.getTime() > Date.now(), 'Pick a time in the future');

export const scheduleSchema = z.object({
  round: z.enum(['technical', 'hr']),
  scheduledAt: future,
  durationMinutes: z.coerce.number().int().min(15).max(240).default(45),
  mode: z.enum(['video', 'onsite']).default('video'), // 'video' = online meeting through an external link
  meetingLink,
  location,
}).superRefine((v, ctx) => {
  if (v.mode === 'video' && !v.meetingLink) ctx.addIssue({ code: 'custom', path: ['meetingLink'], message: 'Add the meeting link (Zoom, Google Meet, Teams...)' });
  if (v.mode === 'onsite' && !v.location) ctx.addIssue({ code: 'custom', path: ['location'], message: 'Add the location for on-site interviews' });
});

export const rescheduleSchema = z.object({
  scheduledAt: future,
  durationMinutes: z.coerce.number().int().min(15).max(240).optional(),
  meetingLink,
  location,
});

export const feedbackSchema = z.object({
  marks: z.coerce.number().min(0, 'Marks must be 0 to 100').max(100, 'Marks must be 0 to 100'),
  rating: z.coerce.number().int().min(1).max(5).optional(),
  recommendation: z.enum(['strong_yes', 'yes', 'no', 'strong_no']).optional(),
  comments: z.string().trim().max(3000).optional(),
});
