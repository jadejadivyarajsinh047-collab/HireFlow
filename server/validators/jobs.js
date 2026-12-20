import { z } from 'zod';

const skillList = z.array(z.string().trim().min(1).max(40)).max(40).default([]);
const num = (min = 0, max = 10_000_000) => z.coerce.number().min(min).max(max);

export const jobSchema = z.object({
  title: z.string().trim().min(3, 'Title is too short').max(120),
  companyName: z.string().trim().min(2, 'Company name is required').max(120),
  description: z.string().trim().min(30, 'Describe the role in at least 30 characters').max(8000),
  responsibilities: z.array(z.string().trim().min(1).max(300)).max(20).default([]),
  requiredSkills: skillList,
  preferredSkills: skillList,
  location: z.string().trim().min(2).max(100),
  workMode: z.enum(['onsite', 'remote', 'hybrid']).default('onsite'),
  employmentType: z.enum(['full-time', 'part-time', 'contract', 'internship']).default('full-time'),
  minExperience: num(0, 40).default(0),
  maxExperience: num(0, 50).default(0),
  salaryMin: num().optional(),
  salaryMax: num().optional(),
  openings: num(1, 1000).default(1),
  applicationFee: num(0, 100000).default(0),
  pipeline: z.array(z.enum(['screening', 'aptitude', 'technical', 'hr'])).max(4).default(['screening', 'aptitude', 'technical', 'hr']).transform((a) => ['screening', 'aptitude', 'technical', 'hr'].filter((s) => a.includes(s))),
  status: z.enum(['draft', 'open', 'closed']).default('open'),
  deadline: z.coerce.date().optional().nullable(),
}).refine((j) => !j.maxExperience || j.maxExperience >= j.minExperience, { path: ['maxExperience'], message: 'Max experience must be at least the minimum' })
  .refine((j) => !j.salaryMax || !j.salaryMin || j.salaryMax >= j.salaryMin, { path: ['salaryMax'], message: 'Max salary must be at least the minimum' });


export const jobQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  location: z.string().trim().max(100).optional(),
  workMode: z.enum(['onsite', 'remote', 'hybrid']).optional(),
  employmentType: z.enum(['full-time', 'part-time', 'contract', 'internship']).optional(),
  maxExperience: z.coerce.number().min(0).max(50).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const applySchema = z.object({
  resumeId: z.string().optional(),
  coverNote: z.string().trim().max(2000).optional(),
});

export const stageSchema = z.object({
  stage: z.enum(['applied', 'screening', 'aptitude', 'technical', 'hr', 'selected', 'rejected']),
});
export const noteSchema = z.object({ text: z.string().trim().min(1).max(2000) });
export const ratingSchema = z.object({ rating: z.coerce.number().int().min(1).max(5) });

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(20).optional(),
  headline: z.string().trim().max(140).optional(),
  location: z.string().trim().max(100).optional(),
  bio: z.string().trim().max(1200).optional(),
  skills: z.array(z.string().trim().min(1).max(40)).max(50).optional(),
  totalExperienceYears: z.coerce.number().min(0).max(50).optional(),
  education: z.array(z.object({
    institution: z.string().trim().min(1).max(120), degree: z.string().trim().min(1).max(80),
    field: z.string().trim().max(80).optional(), startYear: z.coerce.number().optional(), endYear: z.coerce.number().optional(),
  })).max(10).optional(),
  experience: z.array(z.object({
    company: z.string().trim().min(1).max(120), title: z.string().trim().min(1).max(120),
    location: z.string().trim().max(100).optional(), startDate: z.coerce.date().optional(), endDate: z.coerce.date().optional().nullable(),
    current: z.boolean().optional(), description: z.string().trim().max(1000).optional(),
  })).max(20).optional(),
  company: z.object({
    name: z.string().trim().max(120).optional(), website: z.string().trim().max(200).optional(),
    size: z.string().trim().max(40).optional(), about: z.string().trim().max(1500).optional(),
  }).optional(),
});

// ---- aptitude tests
const SECTION = z.enum(['quantitative', 'logical', 'verbal']);

export const questionSchema = z.object({
  section: SECTION,
  text: z.string().trim().min(5, 'Question is too short').max(1500),
  options: z.array(z.string().trim().min(1, 'Options cannot be empty').max(300)).min(2, 'Add at least 2 options').max(6),
  correctIndex: z.coerce.number().int().min(0),
  explanation: z.string().trim().max(1000).optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
}).refine((q) => q.correctIndex < q.options.length, { path: ['correctIndex'], message: 'Mark one of the options as correct' });

export const testSchema = z.object({
  title: z.string().trim().min(3).max(120),
  durationMinutes: z.coerce.number().int().min(1).max(180),
  sectionConfig: z.array(z.object({ section: SECTION, count: z.coerce.number().int().min(1).max(100) })).min(1, 'Choose at least one section')
    .refine((a) => new Set(a.map((s) => s.section)).size === a.length, 'Each section can appear once'),
  marksPerQuestion: z.coerce.number().min(0.25).max(10).default(1),
  negativeMarking: z.coerce.number().min(0).max(10).default(0),
  cutoffPercent: z.coerce.number().min(0).max(100).default(40),
  maxTabSwitches: z.coerce.number().int().min(0).max(20).default(3),
  isActive: z.boolean().default(true),
});

export const answerSchema = z.object({ question: z.string().min(1), selected: z.coerce.number().int().min(0).nullable() });
