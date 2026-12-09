export const SECTION_NAMES = ["Từ vựng và chữ", "Ngữ pháp và đọc hiểu", "Nghe"];
const prompts = [
  [
    "「日本」の読み方は？",
    ["にほん", "にちほん", "ひもと", "にっぽんご"],
    0,
    "日本 đọc là にほん.",
  ],
  [
    "「山」の意味は？",
    ["Sông", "Núi", "Biển", "Trời"],
    1,
    "山 có nghĩa là núi.",
  ],
  ["「水」の読み方は？", ["ひ", "き", "みず", "つち"], 2, "水 đọc là みず."],
  [
    "「月曜日」の意味は？",
    ["Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm"],
    0,
    "月曜日 là thứ hai.",
  ],
  [
    "「人」の読み方は？",
    ["かね", "つき", "ひと", "やま"],
    2,
    "人 đọc là ひと.",
  ],
  [
    "わたし（　）学生です。",
    ["は", "を", "に", "の"],
    0,
    "は đánh dấu chủ đề.",
  ],
  [
    "これはわたし（　）本です。",
    ["に", "の", "を", "へ"],
    1,
    "の thể hiện sở hữu.",
  ],
  [
    "毎日、学校（　）行きます。",
    ["を", "が", "へ", "の"],
    2,
    "へ chỉ hướng di chuyển.",
  ],
  [
    "これは本です（　）。",
    ["か", "を", "に", "の"],
    0,
    "か ở cuối câu tạo câu hỏi.",
  ],
  [
    "わたし __ ★ __ __。",
    ["は", "学生", "です", "。"],
    1,
    "学生 đứng ở vị trí ★.",
  ],
  [
    "Nghe mẫu: これは何ですか。",
    ["本です", "五時です", "月曜日です", "学校へ"],
    0,
    "Câu hỏi hỏi đây là cái gì.",
  ],
  [
    "Nghe mẫu: 何曜日ですか。",
    ["三つです", "月曜日です", "人です", "水です"],
    1,
    "Câu hỏi hỏi thứ trong tuần.",
  ],
  ["Nghe mẫu: 何を飲みますか。", ["山", "学校", "水", "駅"], 2, "水 là nước."],
  [
    "Nghe mẫu: どこへ行きますか。",
    ["学校", "昨日", "七つ", "木"],
    0,
    "学校 là trường học.",
  ],
  [
    "Nghe mẫu: 何時ですか。",
    ["本", "五時", "火曜日", "人"],
    1,
    "五時 là năm giờ.",
  ],
];
export const questions = ["N5", "N4"].flatMap((level) =>
  prompts.map(([prompt, options, correct, explanation], i) => ({
    id: `q-${level}-${i + 1}`,
    level,
    section: Math.floor(i / 5),
    kind: i === 9 ? "star" : "choice",
    prompt,
    options,
    correct,
    explanation,
    source: level === "N4" ? "AI hỗ trợ" : "Tự soạn",
    audio: null,
    mediaUnavailable: i >= 10,
    groupId: i >= 5 && i < 7 ? `group-${level}` : null,
    removed: false,
    ownerId: "cm",
  })),
);
export const groups = ["N5", "N4"].map((level) => ({
  id: `group-${level}`,
  level,
  section: 1,
  title: "Đoạn hội thoại ngắn",
  passage: "A：これは何ですか。 B：わたしの本です。",
  questionIds: [`q-${level}-6`, `q-${level}-7`],
  source: "Tự soạn",
  removed: false,
  audio: null,
}));
export const exams = [
  ["exam-n5-1", "N5", "N5 — Khởi đầu nhẹ nhàng", "PUBLISHED"],
  ["exam-n5-2", "N5", "N5 — Củng cố nền tảng", "PUBLISHED"],
  ["exam-n4-1", "N4", "N4 — Một bước xa hơn", "PUBLISHED"],
  ["exam-draft", "N5", "Bản nháp ôn tập tháng 12", "DRAFT"],
  ["exam-hidden", "N5", "Đề đang được hiệu đính", "HIDDEN"],
  ["exam-archived", "N5", "Đề lưu trữ tháng 11", "ARCHIVED"],
].map(([id, level, title, status]) => ({
  id,
  level,
  title,
  status,
  type: "shortened",
  source: id === "exam-n4-1" ? "AI hỗ trợ" : "Tự soạn",
  reviewed: id === "exam-n5-1",
  ownerId: "cm",
  publishedAt: "2026-12-08T08:00:00Z",
  sections: SECTION_NAMES.map((name, section) => ({
    name,
    minutes: 5,
    questionIds: questions
      .filter((q) => q.level === level && q.section === section)
      .map((q) => q.id),
  })),
  reason: status === "HIDDEN" ? "Đang kiểm tra lại cách diễn đạt." : "",
}));
