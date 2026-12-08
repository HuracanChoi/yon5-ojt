import type { RouteObject } from "react-router-dom";
import NotFound from "../pages/NotFound";
import Home from "../pages/home/page";
import LoginPage from "../pages/login/page";
import SubjectGroupPage from "../pages/subjects/page";
import QuizPage from "../pages/quiz/page";
import ResultPage from "../pages/result/page";
import WrongNotesPage from "../pages/wrong-notes/page";
import PracticalTestPage from "../pages/practical/page";
import PracticalQuizPage from "../pages/practical/quiz/page";
import PracticalResultPage from "../pages/practical/result/page";
import AdminHomePage from "../pages/admin/page";
import AdminQuestionsPage from "../pages/admin/questions/page";
import AdminCoursesPage from "../pages/admin/courses/page";
import AdminMembersPage from "../pages/admin/members/page";
import AdminReportsPage from "../pages/admin/reports/page";
import AdminMemberDetailPage from "../pages/admin/member-detail/page";
import RequireSession from "../components/feature/RequireSession";

const routes: RouteObject[] = [
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/",
    element: (
      <RequireSession>
        <Home />
      </RequireSession>
    ),
  },
  {
    path: "/practical",
    element: (
      <RequireSession>
        <PracticalTestPage />
      </RequireSession>
    ),
  },
  {
    path: "/practical/quiz",
    element: (
      <RequireSession>
        <PracticalQuizPage />
      </RequireSession>
    ),
  },
  {
    path: "/practical/result",
    element: (
      <RequireSession>
        <PracticalResultPage />
      </RequireSession>
    ),
  },
  {
    path: "/subjects/:groupKey",
    element: (
      <RequireSession>
        <SubjectGroupPage />
      </RequireSession>
    ),
  },
  {
    path: "/quiz/:subjectId",
    element: (
      <RequireSession>
        <QuizPage />
      </RequireSession>
    ),
  },
  {
    path: "/result/:subjectId",
    element: (
      <RequireSession>
        <ResultPage />
      </RequireSession>
    ),
  },
  {
    path: "/wrong-notes",
    element: (
      <RequireSession>
        <WrongNotesPage />
      </RequireSession>
    ),
  },
  {
    path: "/admin",
    element: (
      <RequireSession>
        <AdminHomePage />
      </RequireSession>
    ),
  },
  {
    path: "/admin/questions",
    element: (
      <RequireSession>
        <AdminQuestionsPage />
      </RequireSession>
    ),
  },
  {
    path: "/admin/courses",
    element: (
      <RequireSession>
        <AdminCoursesPage />
      </RequireSession>
    ),
  },
  {
    path: "/admin/members",
    element: (
      <RequireSession>
        <AdminMembersPage />
      </RequireSession>
    ),
  },
  {
    path: "/admin/reports",
    element: (
      <RequireSession>
        <AdminReportsPage />
      </RequireSession>
    ),
  },
  {
    path: "/admin/members/:id",
    element: (
      <RequireSession>
        <AdminMemberDetailPage />
      </RequireSession>
    ),
  },
  {
    path: "*",
    element: <NotFound />,
  },
];

export default routes;