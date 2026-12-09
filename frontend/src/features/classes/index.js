import { lazy } from "react";

export { JoinedClassesPage } from "./pages/JoinedClassesPage.jsx";
export { TeachingClassesPage } from "./pages/TeachingClassesPage.jsx";
export { LearnerClassPage } from "./pages/LearnerClassPage.jsx";
export const TeacherClassPage = lazy(async () => {
  const { TeacherClassPage: Page } = await import("./pages/TeacherClassPage.jsx");
  return { default: Page };
});
export { LearnerAssignmentPage } from "./pages/LearnerAssignmentPage.jsx";
export { TeacherAssignmentPage } from "./pages/TeacherAssignmentPage.jsx";
export { CreateAssignmentPage } from "./pages/CreateAssignmentPage.jsx";
export { GradebookPage } from "./pages/GradebookPage.jsx";
export { TeamGamePage } from "./pages/TeamGamePage.jsx";

