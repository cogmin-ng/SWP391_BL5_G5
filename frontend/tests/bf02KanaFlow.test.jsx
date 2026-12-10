import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { AppRouter } from "../src/app/router.jsx";
import { AppProviders } from "../src/app/providers.jsx";
import { createBf02DraftGateway } from "./fixtures/bf02DraftGateway.js";
import { createMockGateway } from "../mocks/implementations/createMockGateway.js";
import { matchesStroke } from "../src/features/writing/model/strokeRecognition.js";
import { addDays, vietnamDay } from "../src/shared/utils/formatDate.js";

const guide = {
  getTotalLength: () => 70,
  getPointAtLength: (offset) => ({ x: 20 + offset, y: 55 }),
};
const clip = "/audio/kana/seion/he.mp3";
const kana = {
  id: "301", item_type: "KANA", text: "へ", reading: "he", level: "FOUNDATION",
  table: "HIRAGANA", group: "BASIC", row: "h", audio_url: clip,
  stroke_paths: ["M20 55 L90 55"],
};
const now = "2026-12-10T06:30:00Z";
const due = "2026-12-11";

function mount(gateway) {
  render(
    <AppProviders gateway={gateway}>
      <MemoryRouter initialEntries={["/kana"]}>
        <AppRouter />
      </MemoryRouter>
    </AppProviders>,
  );
}

function draw(pad, from, to) {
  fireEvent.pointerDown(pad, { pointerId: 1, button: 0, clientX: from.x, clientY: from.y });
  fireEvent.pointerUp(pad, { pointerId: 1, button: 0, clientX: to.x, clientY: to.y });
}

async function openWriting(gateway, guest = false) {
  const user = userEvent.setup();
  mount(gateway);
  await user.click(await screen.findByRole("link", { name: /へ\s*he/ }));
  expect(await screen.findByRole("heading", { name: "Khám phá chữ へ" })).toBeVisible();
  expect(screen.getByLabelText("Nghe phát âm")).toHaveAttribute("src", clip);
  await user.click(screen.getByRole("button", { name: "Xem thứ tự nét" }));
  expect(screen.getByRole("img", { name: "Thứ tự 1 nét của chữ へ" })).toBeVisible();
  await user.click(screen.getByRole("link", { name: guest ? "Thử viết" : "Luyện viết" }));
  await user.selectOptions(await screen.findByLabelText("Chế độ viết"), "recall");
  expect(screen.queryByText(/Bắt đầu ở chấm/)).not.toBeInTheDocument();
  const pad = screen.getByRole("img", { name: /Vùng viết/ });
  vi.spyOn(pad, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, width: 109, height: 109 });
  return { user, pad };
}

describe("BF-02 Kana → chi tiết → viết → tiến độ", () => {
  beforeEach(() => {
    // jsdom has no native SVG path measurement or pointer capture.
    vi.stubGlobal("PointerEvent", class extends MouseEvent {
      constructor(type, init) {
        super(type, init);
        this.pointerId = init.pointerId;
      }
    });
    Object.assign(SVGElement.prototype, guide, {
      setPointerCapture() {},
      releasePointerCapture() {},
    });
  });
  afterEach(() => {
    for (const key of [...Object.keys(guide), "setPointerCapture", "releasePointerCapture"]) {
      delete SVGElement.prototype[key];
    }
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("scores direction and shape, retaining the level and due date in the mock flow", async () => {
    const gateway = createMockGateway("learner");
    const { user, pad } = await openWriting(gateway);
    draw(pad, { x: 90, y: 55 }, { x: 20, y: 55 });
    expect(screen.getByText(/Nét sai, hãy thử lại/)).toBeVisible();
    for (let repeat = 0; repeat < 2; repeat++) {
      draw(pad, { x: 90, y: 55 }, { x: 20, y: 55 });
    }
    expect(screen.getByText(/Đã hiện gợi ý sau 3 lần sai cùng nét/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Hoàn thành lượt" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Viết lại" }));
    draw(pad, { x: 20, y: 55 }, { x: 90, y: 55 });
    expect(screen.getByText(/Nét đúng/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Hoàn thành lượt" }));
    expect(await screen.findByText(/Mức thuộc 0 → 1.*\+10 XP/)).toBeVisible();
    await user.click(screen.getByRole("link", { name: "Xem tiến độ", exact: true }));
    const row = await screen.findByRole("row", { name: /へ he 1\/5/ });
    expect(within(row).getByText(addDays(vietnamDay(gateway.getDevState().now), 1))).toBeVisible();
  });

  it("lets a guest try a stroke without saving a practice record", async () => {
    const gateway = createMockGateway();
    const save = vi.spyOn(gateway, "submitWriting");
    const { user, pad } = await openWriting(gateway, true);
    draw(pad, { x: 20, y: 55 }, { x: 90, y: 55 });
    await user.click(screen.getByRole("button", { name: "Hoàn thành lượt thử" }));
    expect(await screen.findByText(/Đã thử viết. Kết quả không được lưu/)).toBeVisible();
    expect(save).not.toHaveBeenCalled();
  });

  it("uses the same four screens with HTTP responses and retries with the same idempotency key", async () => {
    const writes = [];
    let mastery = [];
    const page = (items) => Response.json({ items, total: items.length, page: 1, page_size: 100 });
    const fetchImpl = vi.fn(async (input, init) => {
      const url = new URL(input, "http://test");
      expect(init.headers.Authorization).toBe("Bearer sample-token");
      switch (url.pathname) {
        case "/api/v1/kana": return page([kana]);
        case "/api/v1/characters/301": return Response.json(kana);
        case "/api/v1/me/mastery":
          expect(url.searchParams.get("level")).toBe("FOUNDATION");
          expect(url.searchParams.get("type")).toBe("KANA");
          return page(mastery);
        case "/api/v1/writing-attempts":
          expect(init.method).toBe("POST");
          writes.push(init);
          if (writes.length === 1) return Response.json({ error_code: "TEMPORARY",
            message: "Chưa lưu được lượt viết.", request_id: "r1" }, { status: 503 });
          mastery = [{ item_id: "301", mastery_level: 1, next_review_date: due, item: kana }];
          return Response.json({ id: "1001", is_passed: true, mistakes_count: 0,
            mastery_level: 1, next_review_date: due, xp_awarded: 10 }, { status: 201 });
        case "/api/v1/me/progress":
          return Response.json({ now, streak: 1, best_streak: 1, activity: [{ created_at: now }] });
        case "/api/v1/me/xp": return Response.json({ xp: 10, level: 1, achievements: [] });
        default: throw new Error(`Unexpected request: ${input}`);
      }
    });
    const gateway = createBf02DraftGateway({ user: { id: "1", role: "Learner", name: "An" },
      accessToken: "sample-token", fetchImpl });
    const { user, pad } = await openWriting(gateway);
    draw(pad, { x: 20, y: 55 }, { x: 90, y: 55 });
    await user.click(screen.getByRole("button", { name: "Hoàn thành lượt" }));
    expect(await screen.findByText("Chưa lưu được lượt viết.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Hoàn thành lượt" }));
    expect(await screen.findByText(/Mức thuộc 0 → 1.*2026-12-11.*\+10 XP/)).toBeVisible();
    expect(writes).toHaveLength(2);
    expect(writes[0].headers["Idempotency-Key"]).toBeTruthy();
    expect(writes[1]).toEqual(writes[0]);
    expect(JSON.parse(writes[0].body)).toEqual({
      item_id: "301", item_type: "KANA", activity_type: "MEMORY_WRITE", used_hint: false,
      strokes: [{ character_index: 0, points: [{ x: 20, y: 55 }, { x: 90, y: 55 }] }],
    });
    await user.click(screen.getByRole("link", { name: "Xem tiến độ", exact: true }));
    expect(await screen.findByRole("row", { name: /へ he 1\/5 2026-12-11/ })).toBeVisible();
    expect(screen.getByText(/10 XP · Cấp người học/)).toBeVisible();
  });
});

it("compares arc-length samples and rejects paths away from or shorter than the guide", () => {
  expect(matchesStroke([{ x: 20, y: 55 }, { x: 24, y: 55 }, { x: 90, y: 55 }], guide)).toBe(true);
  expect(matchesStroke([{ x: 20, y: 55 }, { x: 55, y: 95 }, { x: 90, y: 55 }], guide)).toBe(false);
  expect(matchesStroke([{ x: 20, y: 55 }, { x: 40, y: 55 }], guide)).toBe(false);
  expect(matchesStroke([{ x: 90, y: 55 }, { x: 20, y: 55 }], guide)).toBe(false);
});
