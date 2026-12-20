import { Router } from 'express';
import { protect, requireRole, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { resumeUpload } from '../middleware/upload.js';
import { scheduleSchema, rescheduleSchema, feedbackSchema, verifyPaymentSchema, refundSchema } from '../validators/interviews.js';
import { questionSchema, testSchema, answerSchema, jobSchema, jobQuerySchema, applySchema, stageSchema, noteSchema, ratingSchema, profileSchema } from '../validators/jobs.js';
import * as resume from '../controllers/resumeController.js';
import * as profile from '../controllers/profileController.js';
import * as jobs from '../controllers/jobController.js';
import * as apps from '../controllers/applicationController.js';
import * as dash from '../controllers/dashboardController.js';
import * as tests from '../controllers/testController.js';
import * as attempts from '../controllers/attemptController.js';
import * as pay from '../controllers/paymentController.js';
import * as iv from '../controllers/interviewController.js';
import * as co from '../controllers/cutoffController.js';
import * as ex from '../controllers/extrasController.js';
import * as an from '../controllers/analyticsController.js';

const r = Router();
const candidate = [protect, requireRole('candidate')];
const recruiter = [protect, requireRole('recruiter', 'admin')];

// public job board
r.get('/jobs', validate(jobQuerySchema, 'query'), jobs.listJobs);
r.get('/jobs/:id', optionalAuth, jobs.getJob);

// profile + resumes
r.get('/profile', protect, profile.getProfile);
r.put('/profile', protect, validate(profileSchema), profile.updateProfile);
r.get('/resumes', ...candidate, resume.listResumes);
r.post('/resumes', ...candidate, (req, res, next) => resumeUpload(req, res, (e) => (e ? next(e) : next())), resume.uploadResume);
r.patch('/resumes/:id/primary', ...candidate, resume.setPrimary);
r.delete('/resumes/:id', ...candidate, resume.deleteResume);
r.get('/resumes/:id/download', protect, resume.downloadResume);

// candidate applications
r.post('/jobs/:jobId/apply', ...candidate, validate(applySchema), apps.applyToJob);
r.get('/applications/mine', ...candidate, apps.myApplications);
r.patch('/applications/:id/withdraw', ...candidate, apps.withdraw);
r.get('/candidate/dashboard', ...candidate, dash.candidateDashboard);

// recruiter
r.get('/recruiter/jobs', ...recruiter, jobs.myJobs);
r.post('/recruiter/jobs', ...recruiter, validate(jobSchema), jobs.createJob);
r.put('/recruiter/jobs/:id', ...recruiter, validate(jobSchema), jobs.updateJob);
r.patch('/recruiter/jobs/:id/status', ...recruiter, jobs.setJobStatus);
r.delete('/recruiter/jobs/:id', ...recruiter, jobs.deleteJob);
r.get('/recruiter/jobs/:jobId/applicants', ...recruiter, apps.jobApplicants);
r.patch('/applications/:id/stage', ...recruiter, validate(stageSchema), apps.updateStage);
r.post('/applications/:id/notes', ...recruiter, validate(noteSchema), apps.addNote);
r.patch('/applications/:id/rating', ...recruiter, validate(ratingSchema), apps.rateApplication);
r.get('/recruiter/dashboard', ...recruiter, dash.recruiterDashboard);

// aptitude tests: recruiter side
r.get('/recruiter/questions', ...recruiter, tests.listQuestions);
r.post('/recruiter/questions', ...recruiter, validate(questionSchema), tests.createQuestion);
r.put('/recruiter/questions/:id', ...recruiter, validate(questionSchema), tests.updateQuestion);
r.delete('/recruiter/questions/:id', ...recruiter, tests.deleteQuestion);
r.get('/recruiter/jobs/:jobId/test', ...recruiter, tests.getJobTest);
r.put('/recruiter/jobs/:jobId/test', ...recruiter, validate(testSchema), tests.saveJobTest);

// aptitude tests: candidate side
r.get('/applications/:id/test', ...candidate, attempts.testInfo);
r.post('/applications/:id/test/start', ...candidate, attempts.startTest);
r.post('/attempts/:id/answer', ...candidate, validate(answerSchema), attempts.saveAnswer);
r.post('/attempts/:id/submit', ...candidate, attempts.submitTest);
r.post('/attempts/:id/tab-switch', ...candidate, attempts.tabSwitch);

// payments
r.post('/applications/:id/pay/order', ...candidate, pay.createOrder);
r.post('/payments/verify', ...candidate, validate(verifyPaymentSchema), pay.verifyPayment);
r.post('/payments/failed', ...candidate, pay.reportFailure);
r.get('/payments/mine', ...candidate, pay.myPayments);
r.get('/payments/:id/receipt', protect, pay.receipt);
r.get('/recruiter/payments', ...recruiter, pay.recruiterEarnings);

// interviews
r.post('/applications/:id/interviews', ...recruiter, validate(scheduleSchema), iv.scheduleInterview);
r.get('/recruiter/interviews', ...recruiter, iv.recruiterInterviews);
r.get('/interviews/mine', ...candidate, iv.candidateInterviews);
r.patch('/interviews/:id', ...recruiter, validate(rescheduleSchema), iv.rescheduleInterview);
r.patch('/interviews/:id/cancel', ...recruiter, iv.cancelInterview);
r.post('/interviews/:id/feedback', ...recruiter, validate(feedbackSchema), iv.submitFeedback);

// next-level extras
r.get('/saved-jobs', ...candidate, ex.listSaved);
r.put('/saved-jobs/:jobId', ...candidate, ex.saveJob);
r.delete('/saved-jobs/:jobId', ...candidate, ex.unsaveJob);
r.get('/interviews/:id/calendar', protect, ex.interviewCalendar);
r.get('/interviews/:id/call-info', protect, ex.callInfo);
r.post('/recruiter/jobs/:jobId/cutoff', ...recruiter, co.applyCutoff);
r.get('/recruiter/jobs/:jobId/export', ...recruiter, ex.exportApplicants);
r.post('/applications/bulk-stage', ...recruiter, ex.bulkStage);
r.post('/recruiter/jobs/:id/clone', ...recruiter, ex.cloneJob);

// analytics
r.get('/recruiter/analytics', ...recruiter, an.recruiterAnalytics);

// admin
const admin = [protect, requireRole('admin')];
r.get('/admin/analytics', ...admin, an.adminAnalytics);
r.get('/admin/jobs', ...admin, an.adminJobs);
r.patch('/admin/jobs/:id/status', ...admin, an.adminSetJobStatus);
r.get('/admin/payments', ...admin, pay.adminPayments);
r.post('/admin/payments/:id/refund', ...admin, validate(refundSchema), pay.refundPayment);
r.get('/admin/activity', ...admin, an.activityLog);
r.post('/admin/announcements', ...admin, ex.announce);
r.get('/admin/users/export', ...admin, ex.exportUsers);
r.get('/admin/dashboard', protect, requireRole('admin'), dash.adminDashboard);
r.get('/admin/users', protect, requireRole('admin'), dash.listUsers);
r.patch('/admin/users/:id/active', protect, requireRole('admin'), dash.setUserActive);

// notifications
r.get('/notifications', protect, dash.listNotifications);
r.get('/notifications/all', protect, an.listAllNotifications);
r.patch('/notifications/read', protect, dash.markRead);
r.delete('/notifications/:id', protect, an.deleteNotification);
r.patch('/notifications/:id/read', protect, dash.markRead);
export default r;
