import { describe, it, expect, vi } from "vitest";
import {
  render,
  screen,
  waitFor,
  fireEvent,
  cleanup,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { AppProviders } from "../src/app/providers.jsx";
import { AppRouter, routeCatalog } from "../src/app/router.jsx";
import { createMockGateway } from "../mocks/implementations/createMockGateway.js";
import { ActionConfirmationDialog } from "../src/features/review-actions/index.js";
import { JoinClassDialog } from "../src/features/classes/components/JoinClassDialog.jsx";
import { ReportDialog } from "../src/features/reports/index.js";
import { ClassFormDialog } from "../src/features/classes/components/ClassFormDialog.jsx";
import { ImportDataDialog } from "../src/features/content-management/components/ImportDataDialog.jsx";
import { CreateStaffAccountDialog } from "../src/features/administration/components/CreateStaffAccountDialog.jsx";
import { DataTable } from "../src/shared/components/ui/Ui.jsx";

function mount(gateway, route) {
  return render(
    <AppProviders gateway={gateway}>
      <MemoryRouter initialEntries={[route]}>
        <AppRouter />
      </MemoryRouter>
    </AppProviders>,
  );
}
async function quizResult(g) {
  await g.startQuiz({ kind: "kana", count: 5 });
  for (let n = 0; n < 5; n++) {
    await g.answerQuiz({ answer: 0 });
    await g.nextQuiz();
  }
}
describe("all documented Pages render with their intended actor", () => {
  expect(routeCatalog).toHaveLength(60);
  for (const [id, path, , roles] of routeCatalog)
    it(`${id} ${path}`, async () => {
      const scenario =
        roles?.[0] === "Content Manager"
          ? "content"
          : roles?.[0] === "Admin"
            ? "admin"
            : roles?.length === 1 && roles[0] === "Teacher"
              ? "teacher"
              : roles
                ? "learner"
                : "guest";
      const g = createMockGateway(scenario);
      let route = path;
      if (path.includes("/quiz/session")) {
        await g.startQuiz({ kind: "kana", count: 5 });
      }
      if (path.includes("/quiz/result")) await quizResult(g);
      if (path === "/exam/session" || path === "/exam/result") {
        const attempt = await g.startExam({
          examId: "exam-n5-1",
          mode: "mock",
        });
        if (path === "/exam/result") {
          await g.submitSection(attempt.id);
          await g.submitSection(attempt.id);
          await g.submitSection(attempt.id);
        }
        route += `?attempt=${attempt.id}`;
      }
      if (path.includes(":id")) {
        const item = path.startsWith("/characters")
          ? "hiragana-a-0"
          : path.startsWith("/words") || path.startsWith("/content/dictionary")
            ? "word-1"
            : path.startsWith("/teachers")
              ? "teacher"
              : path.includes("/classes/")
                ? "class-1"
                : path.includes("/assignments/")
                  ? "assignment-1"
                  : path.includes("/grammar/")
                    ? "grammar-1"
                    : path.includes("/questions/")
                      ? "q-N5-1"
                      : "exam-n5-1";
        route = path.replace(":id", item);
      }
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      mount(g, route);
      await screen.findByRole("heading", { level: 1 });
      await new Promise((resolve) => setTimeout(resolve, 180));
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
      expect(
        errors.mock.calls.filter(
          (c) =>
            String(c[0]).includes("Error") ||
            String(c[0]).includes("not wrapped in act"),
        ),
      ).toEqual([]);
      expect(
        screen.queryByText("Bạn không có quyền truy cập"),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText("Không thể tải dữ liệu"),
      ).not.toBeInTheDocument();
      cleanup();
      errors.mockRestore();
    }, 10000);
});

describe("interaction and gate integration", () => {
  it("keeps assignments, their results and breadcrumbs in the selected teacher class", async () => {
    mount(createMockGateway("teacher"), "/teacher/classes/class-1");
    const tabs = within(await screen.findByRole("navigation", { name: "Các trang của lớp" }));
    await userEvent.click(tabs.getByRole("link", { name: "Bài giao" }));
    expect(await screen.findByRole("link", { name: "Giao bài mới" })).toHaveAttribute(
      "href", "/teacher/classes/class-1/assignments/new",
    );
    await userEvent.click((await screen.findAllByRole("link", { name: "Xem bài giao" }))[0]);
    const resultsLink = await screen.findByRole("link", { name: "Xem kết quả bài giao" });
    expect(resultsLink.getAttribute("href")).toMatch(/^\/teacher\/classes\/class-1\/gradebook\?assignment=/);
    await userEvent.click(resultsLink);
    expect(await screen.findByText("Điểm trung bình")).toBeVisible();
    const trail = within(screen.getByRole("navigation", { name: "Đường dẫn điều hướng" }));
    expect(trail.getByRole("link", { name: "Tổng quan lớp" })).toHaveAttribute("href", "/teacher/classes/class-1");
  });

  it("creates an assignment from a class and returns to that class's assignment route", async () => {
    mount(createMockGateway("teacher"), "/teacher/classes/class-1/assignments/new");
    await userEvent.type(await screen.findByLabelText("Tên bài giao *"), "Bài luyện trong lớp mẫu");
    const items = within(screen.getByRole("region", { name: "Danh sách mục có thể giao" }));
    await userEvent.click(items.getAllByRole("checkbox")[0]);
    fireEvent.change(screen.getByLabelText("Hạn nộp (giờ Việt Nam) *"), {
      target: { value: "2027-01-20T10:00" },
    });
    await userEvent.click(screen.getByRole("button", { name: "Giao bài", exact: true }));
    expect(await screen.findByRole("heading", { name: "Bài luyện trong lớp mẫu" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Quay lại bài giao của lớp" })).toHaveAttribute(
      "href", "/teacher/classes/class-1/assignments",
    );
  });

  it("links the prototype terms and privacy notices from the public footer", async () => {
    mount(createMockGateway(), "/");
    const footer = within(screen.getByRole("contentinfo"));
    await userEvent.click(footer.getByRole("link", { name: "Điều khoản sử dụng" }));
    expect(await screen.findByRole("heading", { name: "Điều khoản sử dụng", level: 1 })).toBeVisible();
    const info = within(screen.getByRole("contentinfo"));
    await userEvent.click(info.getByRole("link", { name: "Chính sách bảo mật" }));
    expect(await screen.findByRole("heading", { name: "Chính sách bảo mật", level: 1 })).toBeVisible();
  });
  it("uses the role header shortcuts and keeps the workspace on account actions", async () => {
    mount(createMockGateway("teacher"), "/teacher");
    const quick = within(screen.getByRole("navigation", { name: "Lối tắt nhanh" }));
    expect(quick.getByRole("link", { name: "Giao bài" })).toHaveAttribute("href", "/teacher/assignments/new");
    const account = within(screen.getByRole("navigation", { name: "Tài khoản" }));
    expect(account.queryByRole("link", { name: "Đổi mật khẩu" })).not.toBeInTheDocument();
    await userEvent.click(account.getByRole("link", { name: "Hồ sơ & cài đặt" }));
    const tabs = within(await screen.findByRole("navigation", { name: "Nhóm cài đặt" }));
    await userEvent.click(tabs.getByRole("link", { name: "Đổi mật khẩu" }));
    expect(await screen.findByRole("heading", { name: "Đổi mật khẩu", level: 2 })).toBeVisible();
    await userEvent.click(tabs.getByRole("link", { name: "Xóa tài khoản" }));
    expect(screen.getByRole("heading", { name: "Xóa tài khoản", level: 2 })).toBeVisible();
    expect(screen.getByRole("navigation", { name: "Điều hướng chính" })).toBeVisible();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("uses the role home and dictionary parent in the word breadcrumb", async () => {
    mount(createMockGateway("learner"), "/words/word-1");
    const trail = within(screen.getByRole("navigation", { name: "Đường dẫn điều hướng" }));
    expect(trail.getByRole("link", { name: "Tổng quan" })).toHaveAttribute("href", "/dashboard");
    expect(trail.getByText("Chi tiết từ vựng")).toHaveAttribute("aria-current", "page");
    await userEvent.click(trail.getByRole("link", { name: "Tra cứu" }));
    expect(await screen.findByRole("heading", { name: "Tra cứu", level: 1 })).toBeVisible();
  });

  it("opens a dashboard explanation with a source and a purpose", async () => {
    mount(createMockGateway("admin"), "/admin");
    await userEvent.click(await screen.findByRole("button", { name: "Cách tính số liệu" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Cách tính · Tài khoản theo vai trò" }));
    expect(dialog.getByText("Nguồn và cách tính")).toBeVisible();
    expect(dialog.getByText("Dùng để làm gì?")).toBeVisible();
  });

  it("finds Vietnamese table results without accents and resets to the first page", async () => {
    const rows = Array.from({ length: 10 }, (_, index) => ({
      id: index,
      name: index === 9 ? "Đề ôn tháng mười" : `Đề N5 ${index + 1}`,
    }));
    render(<DataTable caption="Đề thi" columns={[{ key: "name", label: "Tên đề" }]} rows={rows} />);
    expect(screen.queryByText("Đề ôn tháng mười")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Trang sau" }));
    expect(screen.getByText("Trang 2 / 2")).toBeVisible();
    await userEvent.type(screen.getByRole("searchbox", { name: "Tìm trong đề thi" }), "de on");
    expect(screen.getByText("Đề ôn tháng mười")).toBeVisible();
    expect(screen.getByText("1–1 / 1 kết quả")).toBeVisible();
  });

  it("keeps the sidebar collapsed when changing pages and can restore it", async () => {
    mount(createMockGateway("learner"), "/dashboard");
    await screen.findByRole("heading", { name: "Hôm nay của bạn" });
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Ẩn thanh bên" }));
    expect(screen.getByRole("button", { name: "Hiện thanh bên" })).toHaveAttribute(
      "aria-expanded", "false",
    );
    await user.click(await screen.findByRole("link", { name: "Ôn ngay" }));
    await screen.findByRole("heading", { name: "Ôn tập hôm nay", level: 1 });
    await user.click(screen.getByRole("button", { name: "Hiện thanh bên" }));
    expect(screen.getByRole("button", { name: "Ẩn thanh bên" })).toHaveAttribute(
      "aria-expanded", "true",
    );
  });

  it("S06 links to the nearest upcoming open assignment in a joined class", async () => {
    const gateway = createMockGateway("learner");
    mount(gateway, "/dashboard");
    const assignment = await screen.findByRole("link", { name: "Mở bài giao" });
    expect(assignment).toHaveAttribute("href", "/assignments/assignment-1");
    expect(screen.queryByText("Luyện kana tuần trước")).not.toBeInTheDocument();
    await userEvent.click(assignment);
    expect(await screen.findByRole("heading", { level: 1, name: "Viết những con số đầu tiên" })).toBeVisible();
  });

  it("S21 practice feedback appears after the answer and stays tied to the current question", async () => {
    const gateway = createMockGateway("learner");
    const attempt = await gateway.startExam({ examId: "exam-n5-1", mode: "practice" });
    mount(gateway, `/exam/session?attempt=${attempt.id}`);
    const answer = await screen.findByRole("radio", { name: "にほん", exact: true });
    expect(screen.queryByText("Đúng rồi.")).not.toBeInTheDocument();
    await userEvent.click(answer);
    expect(await screen.findByText("Đúng rồi.")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Câu tiếp" }));
    expect(screen.queryByText("Đúng rồi.")).not.toBeInTheDocument();
    expect(screen.getByText("Câu 2 / 5")).toBeVisible();
  });

  it("product Login has no role selector and invalid auth does not navigate", async () => {
    const g = createMockGateway();
    const user = userEvent.setup();
    mount(g, "/login");
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("Email *"), "learner@komorebi.test");
    await user.type(screen.getByLabelText("Mật khẩu *"), "wrong");
    await user.click(
      screen.getByRole("button", { name: "Đăng nhập", exact: true }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Email hoặc mật khẩu",
    );
    expect(g.session()).toBeNull();
  });
  it("S03 shows registration success at Login after password registration", async () => {
    const gateway = createMockGateway();
    mount(gateway, "/register?returnTo=%2Fwords%2Fword-1");
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Họ tên *"), "An");
    await user.type(screen.getByLabelText("Email *"), "newlearner@test.vn");
    await user.type(screen.getByLabelText("Mật khẩu mới *"), "Study123");
    await user.click(screen.getByRole("checkbox", { name: /Tôi đồng ý/ }));
    await user.click(screen.getByRole("button", { name: "Tạo tài khoản" }));
    expect(await screen.findByRole("heading", { name: "Chào bạn trở lại" })).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("Đăng ký tài khoản thành công");
    expect(gateway.session()).toBeNull();
    await user.type(screen.getByLabelText("Email *"), "newlearner@test.vn");
    await user.type(screen.getByLabelText("Mật khẩu *"), "Study123");
    await user.click(screen.getByRole("button", { name: "Đăng nhập", exact: true }));
    expect(await screen.findByRole("heading", { name: /^Từ vựng ·/ })).toBeVisible();
  });
  it("a Guest opening a word detail from search is sent to Login", async () => {
    const { container } = mount(createMockGateway(), "/dictionary?kind=word");
    const word = await waitFor(() => {
      const result = container.querySelector('a[href="/words/word-1"]');
      expect(result).toBeVisible();
      return result;
    });
    await userEvent.click(word);
    expect(await screen.findByRole("heading", { name: "Chào bạn trở lại" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Đăng ký" })).toHaveAttribute(
      "href", "/register?returnTo=%2Fwords%2Fword-1",
    );
  });
  it("S03 can show the password and send a new Google account to Login", async () => {
    const gateway = createMockGateway();
    mount(gateway, "/register");
    const password = screen.getByLabelText("Mật khẩu mới *");
    const toggle = screen.getByRole("button", { name: "Hiện mật khẩu" });
    await userEvent.click(toggle);
    expect(password).toHaveAttribute("type", "text");
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(toggle);
    expect(password).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "Tiếp tục với Google" })).toBeDisabled();
    await userEvent.click(screen.getByRole("checkbox", { name: /Tôi đồng ý/ }));
    await userEvent.click(screen.getByRole("button", { name: "Tiếp tục với Google" }));
    await userEvent.type(screen.getByLabelText("Email do Google trả về (mẫu) *"), "study@komorebi.test");
    await userEvent.click(screen.getByRole("button", { name: "Tiếp tục mô phỏng" }));
    expect(await screen.findByRole("heading", { name: "Chào bạn trở lại" })).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("Đăng ký tài khoản thành công");
    expect(gateway.session()).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Tiếp tục với Google" }));
    await userEvent.type(screen.getByLabelText("Email do Google trả về (mẫu) *"), "study@komorebi.test");
    await userEvent.click(screen.getByRole("button", { name: "Tiếp tục mô phỏng" }));
    expect(await screen.findByRole("heading", { name: "Hôm nay của bạn", level: 1 })).toBeVisible();
    expect(gateway.session().email).toBe("study@komorebi.test");
  });
  it("staff cannot open learning by direct route", async () => {
    mount(createMockGateway("admin"), "/dashboard");
    expect(
      await screen.findByText("Bạn không có quyền truy cập"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Chào Khánh/)).not.toBeInTheDocument();
  });
  it("a Teacher opening the Learner dashboard is offered the teaching workspace", async () => {
    mount(createMockGateway("teacher"), "/dashboard");
    expect(await screen.findByText("Bạn không có quyền truy cập")).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Hôm nay của bạn" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("link", { name: "Về không gian của bạn" }));
    expect(await screen.findByRole("heading", { name: "Một lớp học, nhiều khởi đầu" })).toBeVisible();
    expect(screen.queryByRole("link", { name: "Chuyển sang tự học" })).not.toBeInTheDocument();
  });
  it("shows the first of three strokes for あ and hides the guide in recall mode", async () => {
    mount(createMockGateway(), "/writing/hiragana-a-0");
    expect(await screen.findByText(/Nét 1 \/ 3 · Bắt đầu ở chấm số 1/)).toBeVisible();
    await userEvent.selectOptions(screen.getByLabelText("Chế độ viết"), "recall");
    expect(screen.queryByText(/Bắt đầu ở chấm số 1/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Xem gợi ý" }));
    expect(screen.getByText(/Nét 1 \/ 3 · Bắt đầu ở chấm số 1/)).toBeVisible();
  });
  it("mandatory deletion gate cannot Escape; declining ends session", async () => {
    const g = createMockGateway("pending-deletion");
    mount(g, "/dashboard");
    const modal = await screen.findByRole("dialog");
    fireEvent(modal, new Event("cancel", { cancelable: true }));
    expect(g.session().status).toBe("PENDING_DELETION");
    expect(modal).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Không hủy — đăng xuất" }),
    );
    await waitFor(() => expect(g.session()).toBeNull());
    expect(
      await screen.findByRole("heading", { name: "Chào bạn trở lại" }),
    ).toBeInTheDocument();
  });
  it("confirmation validates reason and mutation before closing", async () => {
    const submit = vi.fn();
    const close = vi.fn();
    render(
      <ActionConfirmationDialog
        title="Gỡ nội dung"
        description="Có lý do"
        reasonRequired
        onConfirm={submit}
        onClose={close}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Xác nhận" }));
    expect(submit).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText("Lý do *"), "Hiệu đính");
    await userEvent.click(screen.getByRole("button", { name: "Xác nhận" }));
    await waitFor(() => expect(submit).toHaveBeenCalledWith("Hiệu đính"));
  });
  it("S59 validates code then waits for explicit consent; S60 creates a real mock class", async () => {
    const g = createMockGateway("learner");
    render(
      <AppProviders gateway={g}>
        <MemoryRouter>
          <JoinClassDialog onClose={() => {}} />
        </MemoryRouter>
      </AppProviders>,
    );
    await userEvent.type(screen.getByLabelText("Mã lớp 6 ký tự *"), "KANA26");
    await userEvent.click(screen.getByRole("button", { name: "Kiểm tra mã" }));
    await screen.findByText("Nhập môn tháng 12");
    expect(
      screen.getByRole("button", { name: "Đồng ý tham gia" }),
    ).toBeDisabled();
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(
      screen.getByRole("button", { name: "Đồng ý tham gia" }),
    );
    await waitFor(async () =>
      expect((await g.listClasses()).some((c) => c.id === "class-2")).toBe(
        true,
      ),
    );
    cleanup();
    g.setScenario("teacher");
    render(
      <AppProviders gateway={g}>
        <MemoryRouter>
          <ClassFormDialog onClose={() => {}} />
        </MemoryRouter>
      </AppProviders>,
    );
    await userEvent.type(screen.getByLabelText("Tên lớp"), "Lớp thử V3");
    await userEvent.click(screen.getByRole("button", { name: "Lưu lớp" }));
    await waitFor(async () =>
      expect(
        (await g.listClasses(true)).some((c) => c.name === "Lớp thử V3"),
      ).toBe(true),
    );
  });
  it("S57/58 send reports and feedback without fake success", async () => {
    const g = createMockGateway("learner");
    const close = vi.fn();
    render(
      <AppProviders gateway={g}>
        <MemoryRouter>
          <ReportDialog targetType="word" targetId="word-2" onClose={close} />
        </MemoryRouter>
      </AppProviders>,
    );
    await userEvent.type(
      screen.getByLabelText("Mô tả lỗi *"),
      "Xin kiểm tra ví dụ.",
    );
    await userEvent.click(screen.getByRole("button", { name: "Gửi báo lỗi" }));
    await waitFor(() => expect(close).toHaveBeenCalled());
    await g.logout();
    await g.login("content@komorebi.test", "Komorebi123");
    expect(
      (await g.reports()).some((r) => r.description === "Xin kiểm tra ví dụ."),
    ).toBe(true);
  });
  it("S62 import dialog and S63 staff creation are contextual, accessible units", async () => {
    const g = createMockGateway("content");
    render(
      <AppProviders gateway={g}>
        <MemoryRouter>
          <ImportDataDialog onClose={() => {}} />
        </MemoryRouter>
      </AppProviders>,
    );
    expect(
      screen.getByRole("dialog", { name: "Nhập dữ liệu & báo cáo" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Tệp CSV hoặc JSON *")).toBeInTheDocument();
    cleanup();
    g.setScenario("admin");
    render(
      <AppProviders gateway={g}>
        <MemoryRouter>
          <CreateStaffAccountDialog onClose={() => {}} />
        </MemoryRouter>
      </AppProviders>,
    );
    expect(
      screen.getByRole("dialog", { name: "Tạo tài khoản nội bộ" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("combobox")).toHaveTextContent(
      "Content ManagerAdmin",
    );
  });
});
