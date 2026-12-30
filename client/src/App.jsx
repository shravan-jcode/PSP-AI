// src/App.jsx
import React from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';

// Layouts
import MainLayout from './layout/MainLayout';
import AuthLayout from './layout/AuthLayout';


// Pages
import HeroSection from './pages/HeroSection';
import Features from './pages/Features';
import Footer from './pages/Footer';
import LearnMore from './pages/LearnMore';
import Login from './pages/Login';
import SignupPage from './pages/SignupPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import ProfilePage from './pages/ProfilePage';

// Teacher
import TeacherDashboard from './pages/Teacher/TeacherDashboard';
import CreateClass from './pages/Teacher/CreateClass';
import SubmissionsList from './pages/Teacher/SubmissionsList';
import CheckPractical from './pages/Teacher/CheckPractical';
import ClassDetail from './pages/Teacher/ClassDetail';
import SubjectPracticals from './pages/Teacher/SubjectPracticals';
import PracticalEditor from './pages/Teacher/PracticalEditor';
import PracticalReport from './pages/Teacher/PracticalReport';
import TeacherCompletionReports from './pages/Teacher/CompletionReports';

// Student
import StudentDashboard from './pages/Student/StudentDashboard';
import JoinClass from './pages/Student/JoinClass';
import EnrolledClass from './pages/Student/EnrolledClass';
import PracticalSubmit from './pages/Student/PracticalSubmit';
import CheckStatus from './pages/Student/CheckStatus';
import StudentCompletionReports from './pages/Student/CompletionReports';
import CompletionCertificate from './pages/Student/CompletionCertificate';

// Protected Routes
import TeacherProtectRoute from "./protected/TeacherProtectRoute";
import StudentProtectRoute from "./protected/StudentProtectRoute";
import AuthRoute from "./protected/AuthRoute";

// Error
import ErrorPage from './pages/ErrorPage';
import AllPracticals from './pages/Teacher/AllPracticals';
import ViewApprovedPractical from './pages/Teacher/ViewApprovedPractical';
import ViewPractical from './pages/Student/ViewPractical';
import VerifyReport from './pages/VerifyReport';

const appRouter = createBrowserRouter([
    {
        path: '/',
        element: <MainLayout />,
        errorElement: <ErrorPage />,
        children: [
            {
                index: true,
                element: (
                    <>
                        <HeroSection />
                        <Features />
                        <Footer />
                    </>
                ),
            },

            // Learn More route
            {
                path: "learn-more",
                element: <LearnMore />,
            },

            {
                element: <AuthLayout />,
                children: [
                    { path: 'login', element: <Login /> },
                    { path: 'signup', element: <SignupPage /> },
                    { path: 'verify-email', element: <VerifyEmailPage /> },
                ]
            },

            {
                element: <AuthRoute />,
                children: [{ path: 'profile', element: <ProfilePage /> }],
            },

            // Teacher Routes
          {
    path: 'teacher',
    element: <TeacherProtectRoute />,
    children: [
        { path: 'dashboard', element: <TeacherDashboard /> },
        { path: 'create-class', element: <CreateClass /> },
        { path: 'class/:classId', element: <ClassDetail /> },
        { path: 'class/:classId/subject/:subjectId', element: <SubjectPracticals /> },
        { path: 'class/:classId/subject/:subjectId/completion', element: <TeacherCompletionReports /> },
        { path: 'class/:classId/subject/:subjectId/practical/new', element: <PracticalEditor /> },
        { path: 'practical/:practicalId', element: <PracticalEditor /> },
        { path: 'practical/:practicalId/report', element: <PracticalReport /> },
        { path: 'submissions', element: <SubmissionsList /> },
        { path: 'check-practical/:practicalId', element: <CheckPractical /> },
        { path: 'all-practicals', element: <AllPracticals /> },
        { path: 'approved/:practicalId', element: <ViewApprovedPractical /> },
    ],
},


            // Student Routes
            {
                path: 'student',
                element: <StudentProtectRoute />,
                children: [
                    { path: 'dashboard', element: <StudentDashboard /> },
                    { path: 'join-class', element: <JoinClass /> },
                    { path: 'my-classes', element: <EnrolledClass /> },
                { path: 'submit/:classId/:subjectId', element: <PracticalSubmit /> },
                { path: "view/:id", element: <ViewPractical /> },


                    { path: 'check-status', element: <CheckStatus /> },
                    { path: 'completion-reports', element: <StudentCompletionReports /> },
                    { path: 'completion-reports/:reportId', element: <CompletionCertificate /> },
                ],
            },

            { path: 'verify/:reportId', element: <VerifyReport /> },

            // Anything else -> 404 page
            { path: '*', element: <ErrorPage /> },
        ]
    }
]);

const App = () => <RouterProvider router={appRouter} />;
export default App;
