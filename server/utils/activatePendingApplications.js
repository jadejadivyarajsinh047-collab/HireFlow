// One-time cleanup after removing payments: applications left in the old "pending_payment"
// status were hidden from recruiters. This activates them and fixes the job's applicant count.
// Run once from the server folder:  node utils/activatePendingApplications.js
import mongoose from 'mongoose';
import { env } from '../config/env.js';

await mongoose.connect(env.mongoUri);
const apps = mongoose.connection.collection('applications');
const jobs = mongoose.connection.collection('jobs');

const pending = await apps.find({ status: 'pending_payment' }, { projection: { job: 1 } }).toArray();
const perJob = new Map();
pending.forEach((a) => perJob.set(String(a.job), (perJob.get(String(a.job)) || 0) + 1));

if (pending.length) {
  await apps.updateMany({ status: 'pending_payment' }, { $set: { status: 'active' }, $unset: { payment: '' } });
  for (const [jobId, n] of perJob) await jobs.updateOne({ _id: new mongoose.Types.ObjectId(jobId) }, { $inc: { applicationsCount: n } });
}
console.log(`Activated ${pending.length} application(s).`);
await mongoose.disconnect();
