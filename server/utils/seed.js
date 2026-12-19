// Dev seed: creates an admin, a demo recruiter and a few sample jobs. Safe to re-run (skips existing).
// Usage: npm run seed   (override with ADMIN_EMAIL / ADMIN_PASSWORD env vars)
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import User from '../models/User.js';
import Job from '../models/Job.js';
import Question from '../models/Question.js';
import Test from '../models/Test.js';

await mongoose.connect(env.mongoUri);

const adminEmail = (process.env.ADMIN_EMAIL || 'admin@hireflow.local').toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@12345';
const recEmail = 'recruiter@hireflow.local';
const recPassword = 'Recruiter@12345';

async function ensure(email, data) {
  let u = await User.findOne({ email });
  if (u) { console.log(`exists: ${email}`); return u; }
  u = await User.create({ email, isEmailVerified: true, ...data });
  console.log(`created: ${email}`);
  return u;
}

await ensure(adminEmail, { name: 'Platform Admin', password: adminPassword, role: 'admin' });
const rec = await ensure(recEmail, { name: 'Demo Recruiter', password: recPassword, role: 'recruiter', company: { name: 'Demo Labs', website: 'https://example.com' } });

if (!(await Job.countDocuments({ recruiter: rec._id }))) {
  const base = { recruiter: rec._id, companyName: 'Demo Labs (sample)', status: 'open' };
  await Job.create([
    { ...base, title: 'Full Stack Developer', location: 'Bengaluru', workMode: 'hybrid', minExperience: 2, maxExperience: 5, salaryMin: 800000, salaryMax: 1500000,
      description: 'Build and ship features across our React and Node.js stack. Sample job for development.',
      requiredSkills: ['JavaScript', 'React', 'Node.js', 'MongoDB'], preferredSkills: ['Docker', 'AWS', 'TypeScript'] },
    { ...base, title: 'Frontend Engineer', location: 'Remote', workMode: 'remote', minExperience: 1, maxExperience: 4,
      description: 'Own the candidate-facing web app. Sample job for development.',
      requiredSkills: ['JavaScript', 'React', 'CSS', 'HTML'], preferredSkills: ['TypeScript', 'Jest'] },
    { ...base, title: 'Data Analyst Intern', location: 'Pune', workMode: 'onsite', employmentType: 'internship', minExperience: 0,
      description: 'Support our hiring analytics with SQL and dashboards. Sample job for development.',
      requiredSkills: ['SQL', 'Excel'], preferredSkills: ['Python', 'Power BI'] },
    { ...base, title: 'Backend Developer', location: 'Hyderabad', workMode: 'onsite', minExperience: 3, maxExperience: 7, applicationFee: 99,
      description: 'Design APIs and services in Node.js. Sample paid-application job for testing payments later.',
      requiredSkills: ['Node.js', 'MongoDB', 'REST'], preferredSkills: ['Redis', 'Docker'] },
  ]);
  console.log('created 4 sample jobs');
}
// Sample question bank (generic practice questions) and a test on the first job, for trying the aptitude flow.
if (!(await Question.countDocuments({ owner: rec._id }))) {
  const mk = (section, text, options, correctIndex, explanation) => ({ owner: rec._id, section, text, options, correctIndex, explanation });
  await Question.create([
    mk('quantitative', 'What is 15% of 240?', ['24', '30', '36', '40'], 2, '240 x 0.15 = 36'),
    mk('quantitative', 'A train covers 180 km in 3 hours. What is its speed in km/h?', ['50', '60', '65', '70'], 1, '180 / 3 = 60'),
    mk('quantitative', 'If 5 pens cost 75 rupees, what do 8 pens cost?', ['100', '110', '120', '130'], 2, 'One pen is 15 rupees, so 8 pens are 120.'),
    mk('quantitative', 'What is the next number: 2, 6, 12, 20, ?', ['28', '30', '32', '26'], 1, 'Differences grow by 2: 4, 6, 8, 10.'),
    mk('quantitative', 'The average of 10, 20 and 30 is:', ['15', '20', '25', '30'], 1, '60 / 3 = 20'),
    mk('logical', 'All roses are flowers. Some flowers fade quickly. Which must be true?', ['All roses fade quickly', 'Some roses are flowers', 'No flowers are roses', 'All flowers are roses'], 1, 'All roses are flowers, so some roses are flowers.'),
    mk('logical', 'Find the odd one out: Apple, Banana, Carrot, Mango', ['Apple', 'Banana', 'Carrot', 'Mango'], 2, 'Carrot is a vegetable; the others are fruits.'),
    mk('logical', 'If A is taller than B and B is taller than C, who is the shortest?', ['A', 'B', 'C', 'Cannot tell'], 2, 'C is shorter than B, who is shorter than A.'),
    mk('logical', 'Complete the pattern: A, C, E, G, ?', ['H', 'I', 'J', 'K'], 1, 'Every second letter.'),
    mk('logical', 'Which number does not belong: 4, 9, 16, 20, 25', ['4', '9', '20', '25'], 2, 'The others are perfect squares.'),
    mk('verbal', 'Choose the synonym of "rapid":', ['Slow', 'Quick', 'Late', 'Weak'], 1, 'Rapid means quick.'),
    mk('verbal', 'Choose the antonym of "scarce":', ['Rare', 'Limited', 'Plentiful', 'Costly'], 2, 'Scarce is the opposite of plentiful.'),
    mk('verbal', 'Pick the correctly spelled word:', ['Recieve', 'Receive', 'Receve', 'Receeve'], 1, 'I before E except after C.'),
    mk('verbal', 'Fill in the blank: She ___ to the office every day.', ['go', 'going', 'goes', 'gone'], 2, 'Third person singular takes "goes".'),
    mk('verbal', 'Choose the word closest in meaning to "abundant":', ['Scarce', 'Plentiful', 'Tiny', 'Hidden'], 1, 'Abundant means plentiful.'),
  ]);
  console.log('created 15 sample questions');
}
const firstJob = await Job.findOne({ recruiter: rec._id }).sort('createdAt');
if (firstJob && !(await Test.exists({ job: firstJob._id }))) {
  await Test.create({
    job: firstJob._id, recruiter: rec._id, title: 'General aptitude (sample)', durationMinutes: 10,
    sectionConfig: [{ section: 'quantitative', count: 3 }, { section: 'logical', count: 3 }, { section: 'verbal', count: 3 }],
    marksPerQuestion: 1, negativeMarking: 0.25, cutoffPercent: 40, maxTabSwitches: 3,
  });
  console.log(`created a sample aptitude test on "${firstJob.title}"`);
}
console.log(`\nAdmin login:     ${adminEmail} / ${adminPassword}\nRecruiter login: ${recEmail} / ${recPassword}\nChange these passwords outside local development.`);
await mongoose.disconnect();
