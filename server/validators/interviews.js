import { z } from 'zod';

export const scheduleSchema = z.object({
  round: z.enum(['technical', 'hr']),
  scheduledAt: z.coerce.date().refine((d) => d.getTime() > Date.now(), 'Pick a time in the future'),
  durationMinutes: z.coerce.number().int().min(15).max(240).default(45),
  mode: z.enum(['video', 'phone', 'onsite']).default('video'),
  meetingLink: z.string().trim().url('Enter a valid link').max(300).optional().or(z.literal('').transform(() => undefined)),
  location: z.string().trim().max(200).optional(),
}).refine((v) => v.mode !== 'video' || !!v.meetingLink, { path: ['meetingLink'], message: 'Add a meeting link for video interviews' })
  .refine((v) => v.mode !== 'onsite' || !!v.location, { path: ['location'], message: 'Add the location for on-site interviews' });

export const rescheduleSchema = z.object({
  scheduledAt: z.coerce.date().refine((d) => d.getTime() > Date.now(), 'Pick a time in the future'),
  durationMinutes: z.coerce.number().int().min(15).max(240).optional(),
  meetingLink: z.string().trim().url().max(300).optional(),
  location: z.string().trim().max(200).optional(),
});

export const feedbackSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  recommendation: z.enum(['strong_yes', 'yes', 'no', 'strong_no']),
  comments: z.string().trim().max(3000).optional(),
});

export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1).optional(),
  razorpay_signature: z.string().min(1).optional(),
  demo: z.boolean().optional(),
});

export const refundSchema = z.object({ reason: z.string().trim().min(3, 'Give a short reason').max(300) });
