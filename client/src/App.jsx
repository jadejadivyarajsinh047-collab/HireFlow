import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import PageLoader from './components/common/PageLoader';
import ProtectedRoute from './components/common/ProtectedRoute';
import DashboardLayout from './components/layout/DashboardLayout';
import ErrorBoundary from './components/common/ErrorBoundary';
// Not lazy: if this file ever lacks a default export the build fails loudly instead of showing a white screen.
import VideoCall from './pages/Shared/VideoCall';

const Landing = lazy(() => import('./pages/Landing/Landing'));
const Login = lazy(() => import('./pages/Auth/Login'));
const Register = lazy(() => import('./pages/Auth/Register'));
const ForgotPassword = lazy(() => import('./pages/Auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/Auth/ResetPassword'));
const VerifyEmail = lazy(() => import('./pages/Auth/VerifyEmail'));

const CandidateDashboard = lazy(() => import('./pages/Candidate/CandidateDashboard'));
const Jobs = lazy(() => import('./pages/Candidate/Jobs'));
const JobDetail = lazy(() => import('./pages/Candidate/JobDetail'));
const Applications = lazy(() => import('./pages/Candidate/Applications'));
const Resumes = lazy(() => import('./pages/Candidate/Resumes'));
const Profile = lazy(() => import('./pages/Candidate/Profile'));

const RecruiterDashboard = lazy(() => import('./pages/Recruiter/RecruiterDashboard'));
const MyJobs = lazy(() => import('./pages/Recruiter/MyJobs'));
const JobForm = lazy(() => import('./pages/Recruiter/JobForm'));
const JobTest = lazy(() => import('./pages/Recruiter/JobTest'));
const QuestionBank = lazy(() => import('./pages/Recruiter/QuestionBank'));
const TestRunner = lazy(() => import('./pages/Candidate/TestRunner'));
const Applicants = lazy(() => import('./pages/Recruiter/Applicants'));

const AdminDashboard = lazy(() => import('./pages/Admin/AdminDashboard'));
const Users = lazy(() => import('./pages/Admin/Users'));
const AdminJobs = lazy(() => import('./pages/Admin/AdminJobs'));
const AdminPayments = lazy(() => import('./pages/Admin/AdminPayments'));
const AdminAnalytics = lazy(() => import('./pages/Admin/AdminAnalytics'));
const Activity = lazy(() => import('./pages/Admin/Activity'));
const SavedJobs = lazy(() => import('./pages/Candidate/SavedJobs'));
const Announcements = lazy(() => import('./pages/Admin/Announcements'));
const HiringProcess = lazy(() => import('./pages/Recruiter/HiringProcess'));
const Notifications = lazy(() => import('./pages/Shared/Notifications'));
const CandidatePayments = lazy(() => import('./pages/Candidate/Payments'));
const CandidateInterviews = lazy(() => import('./pages/Candidate/Interviews'));
const RecruiterInterviews = lazy(() => import('./pages/Recruiter/Interviews'));
const Earnings = lazy(() => import('./pages/Recruiter/Earnings'));
const RecruiterAnalytics = lazy(() => import('./pages/Recruiter/Analytics'));

export default function App() {
  return (
    <ErrorBoundary>
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />

        <Route element={<ProtectedRoute roles={['candidate', 'recruiter']} />}>
          <Route path="/call/:interviewId" element={<VideoCall />} />
        </Route>

        <Route element={<ProtectedRoute roles={['candidate']} />}>
          <Route path="/candidate/test/:applicationId" element={<TestRunner />} />
          <Route path="/candidate" element={<DashboardLayout />}>
            <Route index element={<CandidateDashboard />} />
            <Route path="jobs" element={<Jobs />} />
            <Route path="jobs/:id" element={<JobDetail />} />
            <Route path="applications" element={<Applications />} />
            <Route path="resumes" element={<Resumes />} />
            <Route path="saved" element={<SavedJobs />} />
            <Route path="interviews" element={<CandidateInterviews />} />
            <Route path="payments" element={<CandidatePayments />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="profile" element={<Profile />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={['recruiter']} />}>
          <Route path="/recruiter" element={<DashboardLayout />}>
            <Route index element={<RecruiterDashboard />} />
            <Route path="jobs" element={<MyJobs />} />
            <Route path="jobs/new" element={<JobForm />} />
            <Route path="jobs/:id/edit" element={<JobForm />} />
            <Route path="jobs/:jobId/applicants" element={<Applicants />} />
            <Route path="jobs/:jobId/test" element={<JobTest />} />
            <Route path="jobs/:jobId/process" element={<HiringProcess />} />
            <Route path="questions" element={<QuestionBank />} />
            <Route path="interviews" element={<RecruiterInterviews />} />
            <Route path="earnings" element={<Earnings />} />
            <Route path="analytics" element={<RecruiterAnalytics />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="profile" element={<Profile />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route path="/admin" element={<DashboardLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<Users />} />
            <Route path="jobs" element={<AdminJobs />} />
            <Route path="payments" element={<AdminPayments />} />
            <Route path="analytics" element={<AdminAnalytics />} />
            <Route path="activity" element={<Activity />} />
            <Route path="announcements" element={<Announcements />} />
            <Route path="notifications" element={<Notifications />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
    </ErrorBoundary>
  );
}
