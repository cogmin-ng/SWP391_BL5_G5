# 57 nhóm trách nhiệm component

Tên catalog là hợp đồng đề xuất. Không tạo wrapper rỗng chỉ để trùng tên. Nhóm nhỏ được compose trong Page; control dùng lại từ shared. Một nhóm có source không đồng nghĩa mọi đặc tính đã được nghiệm thu.

| ID | Nhóm nguồn | Triển khai / composition |
|---|---|---|
| C01 | Button | src/shared/components/ui/Ui.jsx |
| C02 | FormField | src/shared/components/forms/FormField.jsx |
| C03 | ChoiceGroup | src/shared/components/ui/Ui.jsx |
| C04 | PageHeader | src/shared/components/ui/Ui.jsx |
| C05 | Card | src/shared/components/ui/Ui.jsx |
| C06 | StatusBadge | src/shared/components/ui/Ui.jsx |
| C07 | ProgressIndicator | src/shared/components/ui/Ui.jsx |
| C08 | AsyncPanel | src/shared/components/ui/Ui.jsx |
| C09 | InlineNotice | src/shared/components/ui/Ui.jsx |
| C10 | DialogFrame | src/shared/components/ui/Ui.jsx |
| C11 | DrawerPanel | src/shared/components/ui/Ui.jsx |
| C12 | DataTable | src/shared/components/ui/Ui.jsx |
| C13 | FilterBar | src/shared/components/forms/FormField.jsx |
| C14 | AudioPlayer | src/shared/components/ui/Ui.jsx |
| C15 | JapaneseText | src/shared/components/ui/Ui.jsx |
| C16 | MediaUploadField | src/shared/components/forms/MediaUploadField.jsx |
| C17 | AppNavigation | src/shared/layouts/RoleLayout.jsx |
| C18 | RoleLayout | src/shared/layouts/RoleLayout.jsx |
| C19 | SessionBoundary | src/app/router.jsx |
| C20 | AccountForm | src/features/account/components/AccountForm.jsx |
| C21 | LearningSettingsForm | src/features/account/components/LearningSettingsForm.jsx |
| C22 | DictionaryBrowser | src/features/dictionary/components/DictionaryBrowser.jsx |
| C23 | DictionaryDetail | src/features/dictionary/components/DictionaryDetail.jsx |
| C24 | WritingWorkspace | src/features/writing/pages/WritingPage.jsx |
| C25 | ReviewQueue | src/features/review/pages/ReviewPage.jsx |
| C26 | QuizWorkspace | src/features/review/pages/QuizSessionPage.jsx |
| C27 | LearningResultPanel | src/shared/components/feedback/LearningResultPanel.jsx |
| C28 | GrammarWorkspace | src/features/grammar/pages/GrammarLearningPage.jsx |
| C29 | ExamBrowser | src/features/exams/pages/ExamCatalogPage.jsx |
| C30 | ExamSession | src/features/exams/pages/ExamSessionPage.jsx |
| C31 | ExamTimer | src/features/exams/components/ExamTimer.jsx |
| C32 | ExamResult | src/features/exams/pages/ExamResultPage.jsx |
| C33 | TeacherDirectory | src/features/teachers/pages/TeacherDirectoryPage.jsx |
| C34 | TeacherApplication | src/features/teachers/pages/TeacherApplicationPage.jsx |
| C35 | ClassWorkspace | src/features/classes/components/ClassWorkspace.jsx |
| C36 | JoinClassDialog | src/features/classes/components/JoinClassDialog.jsx |
| C37 | ClassFormDialog | src/features/classes/components/ClassFormDialog.jsx |
| C38 | AssignmentWorkspace | src/features/classes/pages/CreateAssignmentPage.jsx |
| C39 | GeneratedExamConfig | src/features/classes/components/GeneratedExamConfig.jsx |
| C40 | Gradebook | src/features/classes/components/Gradebook.jsx |
| C41 | DictionaryEditor | src/features/content-management/pages/DictionaryEditorPage.jsx |
| C42 | ImportDataDialog | src/features/content-management/components/ImportDataDialog.jsx |
| C43 | ContentLibrary | src/features/content-management/components/ContentActions.jsx |
| C44 | QuestionEditor | src/features/content-management/pages/QuestionEditorPage.jsx |
| C45 | ExamEditor | src/features/content-management/pages/ExamEditorPage.jsx |
| C46 | GrammarEditor | src/features/content-management/pages/GrammarVersionEditorPage.jsx |
| C47 | ReportDialog | src/features/reports/components/ReportDialog.jsx |
| C48 | ReportInbox | src/features/reports/pages/ReportsPage.jsx |
| C49 | DashboardPanel | src/features/dashboard/components/DashboardPanel.jsx |
| C50 | AccountAdmin | src/features/administration/pages/AccountManagementPage.jsx |
| C51 | TeacherAdmin | src/features/teachers/pages/TeacherManagementPage.jsx |
| C52 | ModerationQueue | src/features/moderation/pages/ModerationPage.jsx |
| C53 | AuditLog | src/features/administration/pages/AuditLogPage.jsx |
| C54 | NotificationCenter | src/features/notifications/pages/NotificationsPage.jsx |
| C55 | ProgressDashboard | src/features/progress/pages/LearningProgressPage.jsx |
| C56 | ResourceWorkspace | src/features/resources/pages/ResourcesPage.jsx |
| C57 | ActionConfirmation | src/features/review-actions/components/ActionConfirmationDialog.jsx |

FilterBar dùng FormField/select ngay tại từng Page, không có state generic. DashboardPanel compose Card/ProgressIndicator. ExamTimer nằm trong ExamSessionPage và gateway reconcile. C27 dùng shared feedback vì viết/quiz/ngữ pháp đều dùng; C41–46 do content-management sở hữu; C57 nhận callback feature, không chứa quyền nghiệp vụ trong shared. AudioPlayer hiển thị unavailable khi thiếu media; không giả phát audio.
