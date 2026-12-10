import { expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { AppRouter } from "../src/app/router.jsx";
import { AppProviders } from "../src/app/providers.jsx";
import { createBf02DraftGateway } from "./fixtures/bf02DraftGateway.js";
import { createMockGateway } from "../mocks/implementations/createMockGateway.js";

const audioUrl = "/audio/kana/seion/a.mp3";
const learner = { id: "1", role: "Learner", name: "An" };
const nextDue = "2026-12-11";
const page = (items) => Response.json({ items, total: items.length, page: 1, page_size: 100 });
const point = { id: "41", title: "です", level: "N5", order: 1, current_version_id: "401", explanation: "Câu khẳng định" };
const exercises = [1, 2].map((id) => ({
  id: String(id), prompt: `Bài ${id}`, kind: "multiple_choice", options: ["です", "でした", "では", "ます"],
}));
const lesson = {
  version_no: 1, structure: "N + です", explanation: "Câu khẳng định",
  examples: [{ text: "学生です", reading: "がくせい", meaning: "Là học sinh" }],
  exercises, source: "Ví dụ kiểm thử",
};

function mount(gateway, route) {
  render(
    <AppProviders gateway={gateway}>
      <MemoryRouter initialEntries={[route]}><AppRouter /></MemoryRouter>
    </AppProviders>,
  );
}

it("logs in and runs dashboard → review → audio quiz → grammar → refreshed queue with HTTP", async () => {
  const questions = Array.from({ length: 5 }, (_, index) => ({
    id: String(100 + index), audio_url: audioUrl, options: ["あ", "か", "さ", "た"],
  }));
  const checkedAnswers = [];
  let quizSubmitted = false;
  let grammarSubmitted = false;
  const fetchImpl = vi.fn(async (input, init) => {
    const url = new URL(input, "http://test");
    const body = init.body && JSON.parse(init.body);
    if (url.pathname === "/api/v1/auth/login") {
      expect(body).toEqual({ email: "learner@example.test", password: "sample-password" });
      return Response.json({ access_token: "test-token", user: { id: "1", name: "An", role: "LEARNER" } });
    }
    expect(init.headers.Authorization).toBe("Bearer test-token");
    switch (url.pathname) {
      case "/api/v1/me/dashboard":
        return Response.json({
          current_level: "N5", daily_goal: 5, today_achieved: 2, due_count: 2,
          mastery_percent: 50, mastery_counts: { mastered: 1, learning: 0, unstarted: 1 }, streak: 3,
        });
      case "/api/v1/review-queue":
        expect(url.searchParams.get("date")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        return Response.json({ items: [
          ...(!quizSubmitted ? [{ item_id: "31", id: "31", item_type: "KANA", text: "あ", level: "FOUNDATION",
            mastery_level: 1, next_review_date: "2026-12-09" }] : []),
          ...(!grammarSubmitted ? [{ id: "41", item_type: "GRAMMAR", title: "です", level: "N5",
            mastery_level: 1, next_review_date: "2026-12-09" }] : []),
        ] });
      case "/api/v1/quiz-sessions":
        expect(body).toEqual({ quiz_type: "KANA", question_count: 5, mode: "AUDIO_RECOGNITION", level: "FOUNDATION" });
        expect(init.headers["Idempotency-Key"]).toBeTruthy();
        return Response.json({ id: "51" }, { status: 201 });
      case "/api/v1/quiz-sessions/51":
        return Response.json({ id: "51", status: "IN_PROGRESS", current_index: 0, questions, answers: [] });
      case "/api/v1/quiz-sessions/51/answers":
        expect(body).toEqual({ question_id: String(100 + checkedAnswers.length), selected_option: 0 });
        expect(init.headers["Idempotency-Key"]).toBeTruthy();
        checkedAnswers.push(body);
        return Response.json({ is_passed: true, correct_option: 0, mastery_level: 2,
          previous_mastery_level: 1, next_review_date: nextDue, xp_awarded: 10 });
      case "/api/v1/quiz-sessions/51/submit":
        expect(checkedAnswers).toHaveLength(5);
        quizSubmitted = true;
        return Response.json({ status: "SUBMITTED" });
      case "/api/v1/grammar-points":
        return page([{ ...point, mastery_level: 1 }]);
      case "/api/v1/grammar-points/41/versions/401":
        return Response.json(lesson);
      case "/api/v1/grammar-attempts":
        expect(body).toEqual({ grammar_version_id: "401", answers: [
          { exercise_id: "1", selected_option: 0 }, { exercise_id: "2", selected_option: 0 },
        ] });
        expect(init.headers["Idempotency-Key"]).toBeTruthy();
        grammarSubmitted = true;
        return Response.json({ is_passed: true, mastery_level: 2, next_review_date: nextDue, xp_awarded: 5,
          exercise_results: [{ exercise_id: "1", explanation: "Kết quả từ máy chủ" }] });
      default:
        throw new Error(`Unexpected request ${url.pathname}`);
    }
  });
  const user = userEvent.setup();
  mount(createBf02DraftGateway({ fetchImpl }), "/login");
  await user.type(screen.getByLabelText(/Email/), "learner@example.test");
  await user.type(screen.getByLabelText(/^Mật khẩu/), "sample-password");
  await user.click(screen.getByRole("button", { name: "Đăng nhập" }));
  await user.click(await screen.findByRole("link", { name: "Ôn ngay" }));
  await user.click(await within(screen.getByRole("main")).findByRole("link", { name: "Quiz", exact: true }));
  await user.selectOptions(screen.getByLabelText("Kiểu nhận diện"), "audio-recognition");
  await user.click(screen.getByRole("button", { name: "Bắt đầu Quiz" }));
  expect(await screen.findByLabelText("Nghe câu hỏi")).toHaveAttribute("src", audioUrl);
  for (let index = 0; index < 5; index++) {
    await user.click(await screen.findByRole("radio", { name: "あ" }));
    await user.click(screen.getByRole("button", { name: "Kiểm tra đáp án" }));
    expect(await screen.findByText("Đúng rồi!")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Tiếp tục" }));
  }
  expect(await screen.findByRole("heading", { name: "5 / 5 câu đúng" })).toBeVisible();
  await user.click(screen.getByRole("link", { name: "Ôn tiếp" }));
  await user.click(await screen.findByRole("link", { name: "Ôn bài tập" }));
  const groups = await screen.findAllByRole("group", { name: "Chọn đáp án" });
  await user.click(screen.getByRole("button", { name: "Nộp lượt bài tập" }));
  expect(await screen.findByText("Hãy trả lời mọi bài tập.")).toBeVisible();
  for (const group of groups) await user.click(within(group).getByRole("radio", { name: "です" }));
  await user.click(screen.getByRole("button", { name: "Nộp lượt bài tập" }));
  expect(await screen.findByText("Kết quả từ máy chủ")).toBeVisible();
  await user.click(screen.getByRole("link", { name: "Về danh sách" }));
  expect(await screen.findByText(/Hôm nay bạn không có mục nào đến hạn ôn/)).toBeVisible();
  expect(fetchImpl.mock.calls.some(([url]) => url.includes("/review-attempts"))).toBe(false);
}, 15000);

it("loads the grammar library with HTTP filters", async () => {
  const fetchImpl = vi.fn(async (input) => {
    const url = new URL(input, "http://test");
    if (url.pathname.endsWith("/grammar-points")) {
      if (url.searchParams.get("filter") === "mastered") return page([]);
      return page([point]);
    }
    return page([{ item_id: "41", mastery_level: 1, next_review_date: nextDue }]);
  });
  const user = userEvent.setup();
  mount(createBf02DraftGateway({ user: learner, fetchImpl }), "/grammar");
  expect(await screen.findByRole("heading", { name: "です" })).toBeVisible();
  await user.selectOptions(screen.getByLabelText("Tiến độ"), "mastered");
  expect(await screen.findByText("Không có bài phù hợp bộ lọc.")).toBeVisible();
  expect(fetchImpl.mock.calls.some(([url]) => url.includes("level=N5&filter=mastered"))).toBe(true);
});

it("loads pronunciation audio and starts listening via the existing quiz session API", async () => {
  let payload;
  const fetchImpl = vi.fn(async (input, init) => {
    if (input.includes("/pronunciation-guides?")) return page([{
      id: "61", title: "Trường âm", description: "Nghe một nhịp dài",
      examples: [{ text: "あ", audio_url: audioUrl }], has_listening_quiz: true,
    }]);
    if (input.endsWith("/quiz-sessions")) {
      payload = JSON.parse(init.body);
      return Response.json({ id: "71" }, { status: 201 });
    }
    return Response.json({ status: "IN_PROGRESS", questions: [
      { id: "801", audio_url: audioUrl, options: [{ id: "a", text: "あ" }, { id: "u", text: "ああ" }] },
    ] });
  });
  const user = userEvent.setup();
  mount(createBf02DraftGateway({ user: learner, fetchImpl }), "/pronunciation");
  expect(await screen.findByLabelText("Nghe あ")).toHaveAttribute("src", audioUrl);
  await user.click(screen.getByRole("button", { name: "Bắt đầu bài nghe" }));
  expect(await screen.findByLabelText("Nghe câu hỏi")).toHaveAttribute("src", audioUrl);
  expect(payload).toMatchObject({ quiz_type: "PRONUNCIATION", guide_id: "61", question_count: 1 });
});

it("keeps the demo mock usable for a Kana listening quiz", async () => {
  const gateway = createMockGateway("learner");
  await gateway.startQuiz({ kind: "kana", count: 5, mode: "audio-recognition" });
  const quiz = await gateway.getQuiz();
  expect(quiz.questions).toHaveLength(5);
  expect(quiz.questions[0].audio).toMatch(/^\/audio\/kana\//);
  expect(quiz.questions[0].options).toHaveLength(4);
  expect(gateway.getDevState().scenario).toBe("learner");
});

it("gets the pronunciation preview result from the mock gateway without changing progress", async () => {
  const gateway = createMockGateway("learner");
  const check = vi.spyOn(gateway, "previewPronunciation");
  const xp = gateway.session().xp;
  const user = userEvent.setup();
  mount(gateway, "/pronunciation");
  await user.click(await screen.findByRole("radio", { name: "おばあさん" }));
  await user.click(screen.getByRole("button", { name: "Xem phản hồi mẫu" }));
  expect(await screen.findByText(/Đúng theo mẫu/)).toBeVisible();
  expect(check).toHaveBeenCalledWith({ guideId: "long", answer: "おばあさん" });
  expect(gateway.session().xp).toBe(xp);
});

it("shows a game load error with a retry action", async () => {
  const gateway = createMockGateway("learner");
  const getQuiz = gateway.getQuiz;
  const read = vi.spyOn(gateway, "getQuiz").mockRejectedValueOnce(new Error("Chưa tải được lượt chơi."));
  const user = userEvent.setup();
  mount(gateway, "/kana-game");
  const start = await screen.findByRole("button", { name: "Bắt đầu trò chơi" });
  expect(read).not.toHaveBeenCalled();
  await user.click(start);
  expect(await screen.findByRole("alert")).toHaveTextContent("Chưa tải được lượt chơi.");
  read.mockImplementation(getQuiz);
  await user.click(screen.getByRole("button", { name: "Thử lại" }));
  expect(await screen.findByRole("group", { name: "Chọn âm" })).toBeVisible();
});

it("requires an injected sample transport for the draft HTTP fixture", () => {
  expect(() => createBf02DraftGateway()).toThrow("Cần cung cấp phản hồi HTTP mẫu");
});

it("starts the Kana game through the same HTTP quiz API", async () => {
  const fetchImpl = vi.fn(async (input, init) => {
    if (input.endsWith("/quiz-sessions")) {
      expect(JSON.parse(init.body)).toMatchObject({ quiz_type: "KANA", purpose: "KANA_GAME", question_count: 5 });
      return Response.json({ id: "81" }, { status: 201 });
    }
    if (input.endsWith("/quiz-sessions/81/answers")) {
      expect(JSON.parse(init.body)).toEqual({ question_id: "901", selected_option: "a" });
      return Response.json({ is_passed: true, correct_option: "a", xp_awarded: 10 });
    }
    expect(input).toMatch(/\/quiz-sessions\/81$/);
    return Response.json({ status: "IN_PROGRESS", questions: [
      { id: "901", prompt: "あ", options: [{ id: "a", text: "a" }, { id: "u", text: "u" }] },
    ] });
  });
  const user = userEvent.setup();
  mount(createBf02DraftGateway({ user: learner, fetchImpl }), "/kana-game");
  await user.click(await screen.findByRole("button", { name: "Bắt đầu trò chơi" }));
  await user.click(await screen.findByRole("radio", { name: "a" }));
  await user.click(screen.getByRole("button", { name: "Chọn đáp án" }));
  expect(await screen.findByText("Đúng rồi!")).toBeVisible();
});
