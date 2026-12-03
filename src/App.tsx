import { lazy, Suspense } from "react";
import { AuthProvider } from './pages/portal/teach/AuthContext';
import ProtectedRoute from './pages/portal/teach/ProtectedRoute';
import RoleGuard from './components/portal/RoleGuard';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import AnnouncementBar from "./components/AnnouncementBar";
import TopInfoBar from "./components/TopInfoBar";
import Header from "./components/Header";
import Footer from "./components/Footer";
import StickyMobileCTA from "./components/StickyMobileCTA";
import ScrollToTop from "./components/ScrollToTop";
import HomePage from "./pages/portal/HomePage";
import PortalLayout from "./components/portal/PortalLayout";
import ConciergeBubble from "./components/agents/ConciergeBubble";
import PortalHandoff from "./components/PortalHandoff";

const CustomLogin = lazy(() => import("./pages/CustomLogin"));
const PortalLogin = lazy(() => import("./pages/portal/teach/PortalLogin"));
const AcceptInvite = lazy(() => import("./pages/portal/teach/AcceptInvite"));
const CourseView = lazy(() => import("./pages/portal/teach/CourseView"));
const GlobalCalendar = lazy(() => import("./pages/portal/teach/GlobalCalendar"));
const Inbox = lazy(() => import("./pages/portal/teach/Inbox"));
const HistoryPage = lazy(() => import("./pages/portal/teach/HistoryPage"));
const HelpPage = lazy(() => import("./pages/portal/teach/HelpPage"));
const InstructorGuide = lazy(() => import("./pages/portal/teach/InstructorGuide"));
const OAuthConsent = lazy(() => import("./pages/OAuthConsent"));
const ForgotPassword = lazy(() => import("./pages/portal/teach/ForgotPassword"));
const UpdatePassword = lazy(() => import("./pages/portal/teach/UpdatePassword"));
const ResetEmailSent = lazy(() => import("./pages/portal/teach/ResetEmailSent"));
const AboutPage = lazy(() => import("./pages/portal/AboutPage"));
const ProgramsPage = lazy(() => import("./pages/portal/ProgramsPage"));
const LocationsPage = lazy(() => import("./pages/portal/LocationsPage"));
const CityLandingPage = lazy(() => import("./pages/portal/CityLandingPage"));
const AdmissionsPage = lazy(() => import("./pages/portal/AdmissionsPage"));
const PreQualificationPage = lazy(() => import("./pages/portal/PreQualificationPage"));
const CohortsPage = lazy(() => import("./pages/portal/CohortsPage"));
const GalleryPage = lazy(() => import("./pages/portal/GalleryPage"));
const ContactPage = lazy(() => import("./pages/portal/ContactPage"));
const BlogPage = lazy(() => import("./pages/portal/BlogPage"));
const HealthcareCareerPath = lazy(() => import("./pages/blog/HealthcareCareerPath"));
const CNATrainingExcellence = lazy(() => import("./pages/blog/CNATrainingExcellence"));
const NursingCareerFoundations = lazy(() => import("./pages/blog/NursingCareerFoundations"));
const HowToBecomeCnaCalifornia = lazy(() => import("./pages/blog/HowToBecomeCnaCalifornia"));
const FastCnaCertificationBayArea = lazy(() => import("./pages/blog/FastCnaCertificationBayArea"));
const CdphApprovedCnaSacramento = lazy(() => import("./pages/blog/CdphApprovedCnaSacramento"));
const HybridCnaClassesStockton = lazy(() => import("./pages/blog/HybridCnaClassesStockton"));
const Programs2027HhaAndCna = lazy(() => import("./pages/blog/Programs2027HhaAndCna"));
const HybridCnaProgramsCalifornia = lazy(() => import("./pages/blog/HybridCnaProgramsCalifornia"));
const CnaStateExamPrep22Skills = lazy(() => import("./pages/blog/CnaStateExamPrep22Skills"));
const CnaSalaryCalifornia2026 = lazy(() => import("./pages/blog/CnaSalaryCalifornia2026"));
const DayInTheLifeOfCna = lazy(() => import("./pages/blog/DayInTheLifeOfCna"));
const FinancingCnaTraining = lazy(() => import("./pages/blog/FinancingCnaTraining"));
const CnaVsHhaVsMedTech = lazy(() => import("./pages/blog/CnaVsHhaVsMedTech"));
const CnaProgramsFremontEastBay = lazy(() => import("./pages/blog/CnaProgramsFremontEastBay"));
const CnaToRnCalifornia = lazy(() => import("./pages/blog/CnaToRnCalifornia"));
const AgentBlogPost = lazy(() => import("./pages/blog/AgentBlogPost"));
const ExamPrepPage = lazy(() => import("./pages/portal/ExamPrepPage"));
const CareersPage = lazy(() => import("./pages/portal/CareersPage"));
const CommunityResourcesPage = lazy(() => import("./pages/portal/CommunityResourcesPage"));
const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const StudentDashboard = lazy(() => import("./pages/portal/teach/StudentDashboard"));
const StudentHome = lazy(() => import("./pages/portal/teach/StudentHome"));
const AssignmentView = lazy(() => import("./pages/portal/teach/AssignmentView"));
const AssignmentDetail = lazy(() => import("./pages/portal/teach/AssignmentDetail"));
const QuizView = lazy(() => import("./pages/portal/teach/QuizView"));
const Account = lazy(() => import("./pages/portal/teach/Account"));
const CareerPortal = lazy(() => import("./pages/portal/teach/CareerPortal"));
const RequiredWork = lazy(() => import("./pages/portal/teach/RequiredWork"));
const AllCoursesPage = lazy(() => import("./pages/portal/teach/AllCoursesPage"));
const PrivacyPolicyPage = lazy(() => import("./pages/portal/PrivacyPolicyPage"));
const TermsOfServicePage = lazy(() => import("./pages/portal/TermsOfServicePage"));
const RefundPolicyPage = lazy(() => import("./pages/portal/RefundPolicyPage"));
const NotFound = lazy(() => import("./pages/portal/NotFound"));
const ComparePage = lazy(() => import("./pages/portal/ComparePage"));
const CompetitorPage = lazy(() => import("./pages/portal/CompetitorPage"));
const StarChartPage = lazy(() => import("./pages/portal/StarChartPage"));
const StarChartIssuePage = lazy(() => import("./pages/portal/StarChartIssuePage"));

const queryClient = new QueryClient();

const AppShell = () => {
  const { pathname } = useLocation();
  const isApp = pathname.startsWith("/portal") || pathname.startsWith("/admin");
  return (
    <div className="min-h-screen flex flex-col">
      {!isApp && <TopInfoBar />}
      {!isApp && <Header />}
      {!isApp && <AnnouncementBar />}
      <div className="flex-grow">
        <Suspense fallback={<div className="flex justify-center py-24" aria-label="Loading"><div className="h-8 w-8 rounded-full border-2 border-purple border-t-transparent animate-spin" /></div>}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/programs" element={<ProgramsPage />} />
          <Route path="/programs/cohorts" element={<CohortsPage />} />
          <Route path="/programs/admissions" element={<AdmissionsPage />} />
          <Route path="/pre-qualification" element={<PreQualificationPage />} />
          <Route path="/programs/exam-prep" element={<ExamPrepPage />} />
          <Route path="/locations" element={<LocationsPage />} />
          <Route path="/cna-classes/:city" element={<CityLandingPage />} />
          <Route path="/careers" element={<CareersPage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/community-resources" element={<CommunityResourcesPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/healthcare-career-path" element={<HealthcareCareerPath />} />
          <Route path="/blog/cna-training-excellence" element={<CNATrainingExcellence />} />
          <Route path="/blog/nursing-career-foundations" element={<NursingCareerFoundations />} />
          <Route path="/blog/how-to-become-cna-in-california" element={<HowToBecomeCnaCalifornia />} />
          <Route path="/blog/fast-cna-certification-bay-area" element={<FastCnaCertificationBayArea />} />
          <Route path="/blog/cdph-approved-cna-training-sacramento" element={<CdphApprovedCnaSacramento />} />
          <Route path="/blog/hybrid-cna-classes-near-stockton" element={<HybridCnaClassesStockton />} />
          <Route path="/blog/programs-2027-hha-and-cna" element={<Programs2027HhaAndCna />} />
          <Route path="/blog/hybrid-cna-programs-california" element={<HybridCnaProgramsCalifornia />} />
          <Route path="/blog/cna-state-exam-prep-22-skills" element={<CnaStateExamPrep22Skills />} />
          <Route path="/blog/cna-salary-california-2026" element={<CnaSalaryCalifornia2026 />} />
          <Route path="/blog/day-in-the-life-of-a-cna" element={<DayInTheLifeOfCna />} />
          <Route path="/blog/financing-cna-training-california" element={<FinancingCnaTraining />} />
          <Route path="/blog/cna-vs-hha-vs-medical-assistant" element={<CnaVsHhaVsMedTech />} />
          <Route path="/blog/cna-programs-fremont-east-bay" element={<CnaProgramsFremontEastBay />} />
          <Route path="/blog/cna-to-rn-california" element={<CnaToRnCalifornia />} />
          <Route path="/blog/:slug" element={<AgentBlogPost />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/compare/:slug" element={<CompetitorPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/refund-policy" element={<RefundPolicyPage />} />
          <Route path="/terms-of-service" element={<TermsOfServicePage />} />
          <Route path="/star-chart" element={<StarChartPage />} />
          <Route path="/star-chart/issue-01" element={<StarChartIssuePage />} />
          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/portal/login" element={<Navigate to="/portal/teach/login" replace />} />
          <Route path="/portal/accept-invite" element={<AcceptInvite />} />
          <Route path="/portal" element={<AuthProvider><RoleGuard><StudentHome /></RoleGuard></AuthProvider>} />
          <Route path="/portal/account" element={<AuthProvider><RoleGuard><Account /></RoleGuard></AuthProvider>} />
          <Route path="/portal/career" element={<AuthProvider><RoleGuard><CareerPortal /></RoleGuard></AuthProvider>} />
          <Route path="/portal/required" element={<AuthProvider><RoleGuard require="instructor"><RequiredWork /></RoleGuard></AuthProvider>} />
          <Route path="/portal/courses" element={<AuthProvider><RoleGuard><AllCoursesPage /></RoleGuard></AuthProvider>} />
          <Route path="/portal/courses/:courseId/*" element={<AuthProvider><RoleGuard><CourseView /></RoleGuard></AuthProvider>} />
          <Route path="/portal/courses/:courseId/assignments/:assignmentId" element={<AuthProvider><RoleGuard><PortalLayout><AssignmentDetail /></PortalLayout></RoleGuard></AuthProvider>} />
          <Route path="/portal/courses/:courseId/quizzes/:quizId" element={<AuthProvider><RoleGuard><PortalLayout><QuizView /></PortalLayout></RoleGuard></AuthProvider>} />
          <Route path="/portal/calendar" element={<AuthProvider><RoleGuard><GlobalCalendar /></RoleGuard></AuthProvider>} />
          <Route path="/portal/inbox" element={<AuthProvider><RoleGuard><Inbox /></RoleGuard></AuthProvider>} />
          <Route path="/portal/history" element={<AuthProvider><RoleGuard><HistoryPage /></RoleGuard></AuthProvider>} />
          <Route path="/portal/help" element={<AuthProvider><RoleGuard><HelpPage /></RoleGuard></AuthProvider>} />
          <Route path="/portal/instructor-guide" element={<AuthProvider><RoleGuard require="instructor"><InstructorGuide /></RoleGuard></AuthProvider>} />

          <Route path="/portal/teach/login"          element={<AuthProvider><PortalLogin /></AuthProvider>} />
          <Route path="/portal/teach/reset" element={<AuthProvider><ForgotPassword /></AuthProvider>} />
          <Route path="/portal/teach/reset/sent" element={<ResetEmailSent />} />
          <Route path="/portal/teach/update-password" element={<AuthProvider><UpdatePassword /></AuthProvider>} />
          <Route path="/portal/teach/invite" element={<AuthProvider><AcceptInvite /></AuthProvider>} />
          <Route path="/portal/teach/create-account" element={<Navigate to="/portal/login" replace />} />
          <Route path="/portal/teach" element={<RoleGuard require="instructor" fallback="/portal"><AuthProvider><ProtectedRoute><CourseView /></ProtectedRoute></AuthProvider></RoleGuard>} />
          <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
      </div>
      {!isApp && <Footer />}
      {!isApp && <StickyMobileCTA />}
      <ConciergeBubble />
    </div>
  );
};

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <ScrollToTop />
          <PortalHandoff />
          <AppShell />
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
