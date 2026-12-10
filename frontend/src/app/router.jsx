import { lazy, Suspense } from "react";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import * as Account from "../features/account/index.js";
import * as Dictionary from "../features/dictionary/index.js";
import * as Review from "../features/review/index.js";
import * as Grammar from "../features/grammar/index.js";
import * as Exams from "../features/exams/index.js";
import * as Classes from "../features/classes/index.js";
import * as Teachers from "../features/teachers/index.js";
import * as Content from "../features/content-management/index.js";
import * as Admin from "../features/administration/index.js";
import { CreditsPage, KanaGamePage, PronunciationPage, ResourcesPage } from "../features/resources/index.js";
import { NotificationsPage } from "../features/notifications/index.js";
import { ReportsPage } from "../features/reports/index.js";
import { ModerationPage } from "../features/moderation/index.js";
import { ActionConfirmationDialog } from "../features/review-actions/index.js";
import { useGateway } from "../shared/hooks/GatewayContext.js";
import { RoleLayout } from "../shared/layouts/RoleLayout.jsx";
import { AsyncPanel, ButtonLink } from "../shared/components/ui/Ui.jsx";
import { navigationFor, homeFor } from "./config/navigation.js";
const L = ["Learner"],
  LEARNING = [...L, "Teacher"],
  STAFF = ["Content Manager"],
  A = ["Admin"],
  ALL = [...L, "Teacher", ...STAFF, ...A];
const WritingPage = lazy(async () => {
  const { WritingPage: Page } = await import("../features/writing/index.js");
  return { default: Page };
});
const LearningProgressPage = lazy(async () => {
  const { LearningProgressPage: Page } = await import("../features/progress/index.js");
  return { default: Page };
});
function dashboardPage(name) {
  return lazy(async () => {
    const load = await import("../features/dashboard/index.js");
    return { default: load[name] };
  });
}
/** Route policy is provisional frontend permission metadata, not backend authority. */
export const routeCatalog = [
  ["S01", "/", Account.WelcomePage, null, "public"],
  ["S02", "/login", Account.LoginPage, null, "authSplit"],
  ["S03", "/register", Account.RegisterPage, null, "authSplit"],
  ["S04", "/reset-password", Account.ResetPasswordPage, null, "auth"],
  ["S05", "/onboarding", Account.OnboardingPage, L, "auth"],
  ["S06", "/dashboard", dashboardPage("LearnerDashboardPage"), L],
  ["S07", "/kana", Dictionary.KanaPage, LEARNING, "public-learning"],
  ["S08", "/dictionary", Dictionary.DictionarySearchPage, L, "public-learning"],
  [
    "S09",
    "/characters/:id",
    Dictionary.CharacterDetailPage,
    LEARNING,
    "public-learning",
  ],
  ["S10", "/words/:id", Dictionary.WordDetailPage, L],
  ["S11", "/topics", Dictionary.TopicLearningPage, L],
  ["S12", "/writing/:id", WritingPage, LEARNING, "session-public"],
  ["S13", "/review", Review.ReviewPage, LEARNING],
  ["S14", "/quiz", Review.QuizSetupPage, LEARNING],
  ["S15", "/quiz/session", Review.QuizSessionPage, LEARNING, "session"],
  ["S16", "/quiz/result", Review.QuizResultPage, LEARNING],
  ["S17", "/grammar", Grammar.GrammarLibraryPage, LEARNING],
  ["S18", "/grammar/:id", Grammar.GrammarLearningPage, LEARNING],
  ["S19", "/exams", Exams.ExamCatalogPage, L],
  ["S20", "/exams/:id", Exams.ExamDetailPage, L],
  ["S21", "/exam/session", Exams.ExamSessionPage, L, "session"],
  ["S22", "/exam/result", Exams.ExamResultPage, L],
  ["S23", "/exam/history", Exams.ExamHistoryPage, L],
  ["S24", "/progress", LearningProgressPage, LEARNING],
  ["S25", "/settings", Account.SettingsPage, ALL],
  ["S26", "/notifications", NotificationsPage, ALL],
  ["S27", "/teachers", Teachers.TeacherDirectoryPage, L, "public-learning"],
  ["S28", "/teachers/:id", Teachers.TeacherProfilePage, L, "public-learning"],
  ["S29", "/teacher-application", Teachers.TeacherApplicationPage, L],
  ["S30", "/classes", Classes.JoinedClassesPage, L],
  ["S31", "/classes/:id", Classes.LearnerClassPage, L],
  ["S32", "/assignments/:id", Classes.LearnerAssignmentPage, L],
  ["S33", "/teacher", dashboardPage("TeacherDashboardPage"), ["Teacher"], "teacher"],
  [
    "S34",
    "/teacher/assignments/new",
    Classes.CreateAssignmentPage,
    ["Teacher"],
    "teacher",
  ],
  ["S35", "/teacher/gradebook", Classes.GradebookPage, ["Teacher"], "teacher"],
  ["S36", "/content", dashboardPage("ContentDashboardPage"), STAFF, "content"],
  [
    "S37",
    "/content/dictionary",
    Content.DictionaryManagementPage,
    STAFF,
    "content",
  ],
  [
    "S38",
    "/content/dictionary/:id",
    Content.DictionaryEditorPage,
    STAFF,
    "content",
  ],
  ["S39", "/content/topics", Content.TopicManagementPage, STAFF, "content"],
  ["S40", "/content/questions", Content.QuestionBankPage, STAFF, "content"],
  [
    "S41",
    "/content/questions/:id",
    Content.QuestionEditorPage,
    STAFF,
    "content",
  ],
  ["S42", "/content/exams", Content.ExamManagementPage, STAFF, "content"],
  ["S43", "/content/exams/:id", Content.ExamEditorPage, STAFF, "content"],
  ["S44", "/content/grammar", Content.GrammarManagementPage, STAFF, "content"],
  [
    "S45",
    "/content/grammar/:id",
    Content.GrammarVersionEditorPage,
    STAFF,
    "content",
  ],
  ["S46", "/reports", ReportsPage, ["Content Manager", "Admin"], "management"],
  ["S47", "/admin", dashboardPage("AdminDashboardPage"), A, "admin"],
  ["S48", "/admin/accounts", Admin.AccountManagementPage, A, "admin"],
  ["S49", "/admin/teachers", Teachers.TeacherManagementPage, A, "admin"],
  ["S50", "/admin/moderation", ModerationPage, A, "admin"],
  ["S51", "/admin/audit", Admin.AuditLogPage, A, "admin"],
  ["S52", "/pronunciation", PronunciationPage, LEARNING],
  ["S53", "/credits", CreditsPage, null, "public-learning"],
  ["S54", "/resources", ResourcesPage, STAFF, "content"],
  ["S55", "/kana-game", KanaGamePage, LEARNING],
  ["S56", "/teacher/team-game", Classes.TeamGamePage, ["Teacher"], "teacher"],
  ["S64", "/forgot-password", Account.ForgotPasswordPage, null, "auth"],
  [
    "S65",
    "/teacher/classes",
    Classes.TeachingClassesPage,
    ["Teacher"],
    "teacher",
  ],
  [
    "S66",
    "/teacher/classes/:id",
      Classes.TeacherClassPage,
    ["Teacher"],
    "teacher",
  ],
  [
    "S67",
    "/teacher/assignments/:id",
    Classes.TeacherAssignmentPage,
    ["Teacher"],
    "teacher",
  ],
];
function roleLayoutFor(user) {
  return {
    Admin: "admin",
    "Content Manager": "content",
    Teacher: "teacher",
  }[user?.role] || "learner";
}

function ScreenBoundary({ component: Page, roles, family }) {
  const { gateway, user } = useGateway();
  const location = useLocation();
  const navigate = useNavigate();
  const guestPublic = ["public-learning", "session-public"].includes(family);
  if (!user && roles && !guestPublic)
    return (
      <Navigate
        to={`/login?returnTo=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  if (user && !roles && (location.pathname === "/" || family === "authSplit" || family === "auth")) {
    return <Navigate to={homeFor(user)} replace />;
  }
  const denied =
    (user && roles && !roles.includes(user.role)) ||
    (user?.teacherState === "SUSPENDED" && family === "teacher");
  const roleShell = roleLayoutFor(user);
  const shell = user ? roleShell
    : family === "session-public" ? "session"
      : family === "public-learning" ? "public" : family;
  return (
    <RoleLayout
      family={shell}
      home={shell === "learner" ? "/dashboard" : homeFor(user)}
      navigation={navigationFor(user, shell)}
      user={user}
      onLogout={async () => {
        await gateway.logout();
        navigate("/");
      }}
    >
      {denied ? (
        <>
          <AsyncPanel
            status="forbidden"
            message="Vai trò hoặc quyền giảng dạy hiện tại không cho phép mở màn này."
          />
          <ButtonLink to={homeFor(user)}>
            Về không gian của bạn
          </ButtonLink>
        </>
      ) : (
        <Suspense fallback={<AsyncPanel status="loading" />}>
          <Page key={`${user?.id || "guest"}-${location.pathname}`} />
        </Suspense>
      )}
    </RoleLayout>
  );
}

function NotFoundPage() {
  const { user } = useGateway();
  return (
    <>
      <h1>Không tìm thấy trang</h1>
      <ButtonLink to={homeFor(user)}>Về trang chủ</ButtonLink>
    </>
  );
}

export function AppRouter() {
  const { gateway, user } = useGateway();
  const navigate = useNavigate();
  if (user?.status === "PENDING_DELETION")
    return (
      <>
        <RoleLayout family="auth">
          <h1>Tài khoản đang chờ xóa</h1>
        </RoleLayout>
        <ActionConfirmationDialog
          mandatory
          title="Hủy yêu cầu xóa tài khoản?"
          description="Trong 30 ngày, chỉ hủy yêu cầu xóa mới đưa tài khoản về ACTIVE. Nếu không hủy, phiên sẽ kết thúc."
          confirmLabel="Hủy yêu cầu xóa"
          cancelLabel="Không hủy — đăng xuất"
          onConfirm={() => gateway.cancelDeletion()}
          onClose={async (done) => {
            if (done)
              navigate(user.forcePassword ? "/settings" : homeFor(user), {
                replace: true,
              });
            else {
              await gateway.logout();
              navigate("/login", { replace: true });
            }
          }}
        />
      </>
    );
  if (user?.forcePassword)
    return (
      <RoleLayout family={roleLayoutFor(user)} user={user} home="/settings"
        onLogout={async () => {
          await gateway.logout();
          navigate("/login", { replace: true });
        }}>
        <Account.SettingsPage />
      </RoleLayout>
    );
  return (
    <Routes>
      {routeCatalog.map(([id, path, Page, roles, family]) => (
        <Route
          key={id}
          path={path}
          element={
            <ScreenBoundary component={Page} roles={roles} family={family} />
          }
        />
      ))}
      {[
        ["/teacher/classes/:id/assignments", Classes.TeacherClassPage],
        ["/teacher/classes/:id/gradebook", Classes.TeacherClassPage],
        ["/teacher/classes/:classId/assignments/new", Classes.CreateAssignmentPage],
        ["/teacher/classes/:classId/assignments/:id", Classes.TeacherAssignmentPage],
      ].map(([path, Page]) => (
        <Route key={path} path={path}
          element={<ScreenBoundary component={Page} roles={["Teacher"]} family="teacher" />} />
      ))}
      <Route path="/privacy" element={<ScreenBoundary component={Account.PrivacyNotice} family="public" />} />
      <Route path="/terms" element={<ScreenBoundary component={Account.TermsNotice} family="public" />} />
      <Route
        path="*"
        element={<ScreenBoundary family="public" component={NotFoundPage} />}
      />
    </Routes>
  );
}
