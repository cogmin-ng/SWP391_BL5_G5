const rows = [
  ["a", "あいうえお", ["a", "i", "u", "e", "o"]],
  ["k", "かきくけこ", ["ka", "ki", "ku", "ke", "ko"]],
  ["s", "さしすせそ", ["sa", "shi", "su", "se", "so"]],
  ["t", "たちつてと", ["ta", "chi", "tsu", "te", "to"]],
  ["n", "なにぬねの", ["na", "ni", "nu", "ne", "no"]],
  ["h", "はひふへほ", ["ha", "hi", "fu", "he", "ho"]],
  ["m", "まみむめも", ["ma", "mi", "mu", "me", "mo"]],
  ["y", "やゆよ", ["ya", "yu", "yo"]],
  ["r", "らりるれろ", ["ra", "ri", "ru", "re", "ro"]],
  ["w", "わをん", ["wa", "wo", "n"]],
  ["g", "がぎぐげご", ["ga", "gi", "gu", "ge", "go"]],
  ["z", "ざじずぜぞ", ["za", "ji", "zu", "ze", "zo"]],
  ["d", "だぢづでど", ["da", "ji", "zu", "de", "do"]],
  ["b", "ばびぶべぼ", ["ba", "bi", "bu", "be", "bo"]],
  ["p", "ぱぴぷぺぽ", ["pa", "pi", "pu", "pe", "po"]],
];
const kanaAudioDirectory = "/audio/kana/";
const combinationSounds = [
  "kya", "kyu", "kyo", "sha", "shu", "sho", "cha", "chu", "cho",
  "nya", "nyu", "nyo", "hya", "hyu", "hyo", "mya", "myu", "myo",
  "rya", "ryu", "ryo", "gya", "gyu", "gyo", "ja", "ju", "jo",
  "bya", "byu", "byo", "pya", "pyu", "pyo",
];
const combinationFiles = {
  sha: "sya", shu: "syu", sho: "syo",
  cha: "cya", chu: "cyu", cho: "cyo",
  ja: "zya", ju: "zyu", jo: "zyo",
};
export const kana = ["hiragana", "katakana"].flatMap((table) =>
  rows.flatMap(([row, chars, sounds], index) =>
    [...chars].map((char, i) => ({
      id: `${table}-${row}-${i}`,
      kind: "kana",
      table,
      row,
      group: index < 10 ? "basic" : "voiced",
      text:
        table === "hiragana"
          ? char
          : String.fromCharCode(char.charCodeAt(0) + 96),
      reading: sounds[i],
      romaji: sounds[i],
      level: "Nhập môn",
      meaning: sounds[i],
      strokes: char === "あ" ? 3 : 2,
      source: "KanjiVG · FUN Japanese Learning",
      audio: `${kanaAudioDirectory}${index < 10 ? "seion" : row === "p" ? "handakuon" : "dakuon"}/${char === "ぢ" ? "di" : char === "づ" ? "du" : sounds[i]}.mp3`,
    })),
  ),
);
export const combinations = [
  "きゃ",
  "きゅ",
  "きょ",
  "しゃ",
  "しゅ",
  "しょ",
  "ちゃ",
  "ちゅ",
  "ちょ",
  "にゃ",
  "にゅ",
  "にょ",
  "ひゃ",
  "ひゅ",
  "ひょ",
  "みゃ",
  "みゅ",
  "みょ",
  "りゃ",
  "りゅ",
  "りょ",
  "ぎゃ",
  "ぎゅ",
  "ぎょ",
  "じゃ",
  "じゅ",
  "じょ",
  "びゃ",
  "びゅ",
  "びょ",
  "ぴゃ",
  "ぴゅ",
  "ぴょ",
].flatMap((text, i) =>
  ["hiragana", "katakana"].map((table) => ({
    id: `${table}-combined-${i}`,
    kind: "kana",
    table,
    group: "combined",
    text:
      table === "hiragana"
        ? text
        : [...text]
            .map((c) => String.fromCharCode(c.charCodeAt(0) + 96))
            .join(""),
    reading: combinationSounds[i],
    level: "Nhập môn",
    audio: `${kanaAudioDirectory}yoon/${combinationFiles[combinationSounds[i]] || combinationSounds[i]}.mp3`,
  })),
);
export const topics = [
  {
    id: "topic-numbers",
    name: "Những con số đầu tiên",
    level: "N5",
    order: 1,
    description: "Từng con số nhỏ, một khởi đầu mới.",
  },
  {
    id: "topic-days",
    name: "Ngày tháng & thiên nhiên",
    level: "N5",
    order: 2,
    description: "Gọi tên những điều ở quanh bạn.",
  },
  {
    id: "topic-life",
    name: "Cuộc sống mỗi ngày",
    level: "N4",
    order: 1,
    description: "Diễn đạt những trải nghiệm quen thuộc.",
  },
];
const kanjiRows = [
  ["一", "いち", "Nhất", "một", "イチ", "ひと", "一", 1],
  ["二", "に", "Nhị", "hai", "ニ", "ふた", "二", 2],
  ["三", "さん", "Tam", "ba", "サン", "み", "一", 3],
  ["四", "よん", "Tứ", "bốn", "シ", "よ", "囗", 5],
  ["五", "ご", "Ngũ", "năm", "ゴ", "いつ", "二", 4],
  ["六", "ろく", "Lục", "sáu", "ロク", "む", "八", 4],
  ["七", "なな", "Thất", "bảy", "シチ", "なな", "一", 2],
  ["八", "はち", "Bát", "tám", "ハチ", "や", "八", 2],
  ["九", "きゅう", "Cửu", "chín", "キュウ", "ここの", "乙", 2],
  ["十", "じゅう", "Thập", "mười", "ジュウ", "とお", "十", 2],
  ["日", "ひ", "Nhật", "ngày; mặt trời", "ニチ", "ひ", "日", 4],
  ["月", "つき", "Nguyệt", "tháng; mặt trăng", "ゲツ", "つき", "月", 4],
  ["火", "ひ", "Hỏa", "lửa", "カ", "ひ", "火", 4],
  ["水", "みず", "Thủy", "nước", "スイ", "みず", "水", 4],
  ["木", "き", "Mộc", "cây", "モク", "き", "木", 4],
  ["金", "かね", "Kim", "vàng; tiền", "キン", "かね", "金", 8],
  ["土", "つち", "Thổ", "đất", "ド", "つち", "土", 3],
  ["山", "やま", "Sơn", "núi", "サン", "やま", "山", 3],
  ["川", "かわ", "Xuyên", "sông", "セン", "かわ", "川", 3],
  ["人", "ひと", "Nhân", "người", "ジン", "ひと", "人", 2],
  ["会", "あう", "Hội", "gặp", "カイ", "あう", "人", 6],
  ["社", "しゃ", "Xã", "công ty", "シャ", "やしろ", "示", 7],
  ["旅", "たび", "Lữ", "du lịch", "リョ", "たび", "方", 10],
  ["駅", "えき", "Dịch", "nhà ga", "エキ", "", "馬", 14],
];
export const kanji = kanjiRows.map(
  ([text, reading, sino, meaning, on, kun, radical, strokes], i) => ({
    id: `kanji-${i + 1}`,
    kind: "kanji",
    text,
    reading,
    sino,
    meaning,
    on,
    kun,
    radical,
    strokes,
    level: i < 20 ? "N5" : "N4",
    topicId: i < 10 ? "topic-numbers" : i < 20 ? "topic-days" : "topic-life",
    verified: i % 4 !== 0,
    mnemonic: i === 0 ? "Một đường ngang: một khởi đầu." : "",
    source: "Mẫu tự biên soạn",
    audio: null,
  }),
);
const wordRows = [
  ["一つ", "ひとつ", "hitotsu", "một cái"],
  ["二つ", "ふたつ", "futatsu", "hai cái"],
  ["三つ", "みっつ", "mittsu", "ba cái"],
  ["四つ", "よっつ", "yottsu", "bốn cái"],
  ["五つ", "いつつ", "itsutsu", "năm cái"],
  ["六つ", "むっつ", "muttsu", "sáu cái"],
  ["七つ", "ななつ", "nanatsu", "bảy cái"],
  ["八つ", "やっつ", "yattsu", "tám cái"],
  ["九つ", "ここのつ", "kokonotsu", "chín cái"],
  ["十", "とお", "too", "mười cái"],
  ["日本", "にほん", "nihon", "Nhật Bản"],
  ["月曜日", "げつようび", "getsuyoubi", "thứ hai"],
  ["火曜日", "かようび", "kayoubi", "thứ ba"],
  ["水曜日", "すいようび", "suiyoubi", "thứ tư"],
  ["木曜日", "もくようび", "mokuyoubi", "thứ năm"],
  ["金曜日", "きんようび", "kinyoubi", "thứ sáu"],
  ["土曜日", "どようび", "doyoubi", "thứ bảy"],
  ["日曜日", "にちようび", "nichiyoubi", "chủ nhật"],
  ["山", "やま", "yama", "ngọn núi"],
  ["人", "ひと", "hito", "con người"],
  ["会社", "かいしゃ", "kaisha", "công ty"],
  ["旅行", "りょこう", "ryokou", "chuyến du lịch"],
  ["駅員", "えきいん", "ekiin", "nhân viên nhà ga"],
  ["会話", "かいわ", "kaiwa", "hội thoại"],
];
export const words = wordRows.map(([text, reading, romaji, meaning], i) => ({
  id: `word-${i + 1}`,
  kind: "word",
  text,
  reading,
  romaji,
  meaning,
  partOfSpeech: "Danh từ",
  level: i < 20 ? "N5" : "N4",
  topicId: i < 10 ? "topic-numbers" : i < 20 ? "topic-days" : "topic-life",
  verified: true,
  example: {
    text: `${text}です。`,
    reading: `${reading}です。`,
    meaning: `Đây là ${meaning}.`,
  },
  source: "Ví dụ mẫu tự biên soạn",
  audio: null,
  strokes: 2,
}));
export const grammar = [
  [
    "grammar-1",
    "N5",
    1,
    "N は N です",
    "Giới thiệu một người hoặc một vật.",
    "わたしは学生です。",
    "わたしはがくせいです。",
  ],
  [
    "grammar-2",
    "N5",
    2,
    "N の N",
    "Nối hai danh từ để chỉ sở hữu hoặc quan hệ.",
    "わたしの本です。",
    "わたしのほんです。",
  ],
  [
    "grammar-3",
    "N4",
    1,
    "V たことがあります",
    "Diễn đạt một trải nghiệm đã từng có.",
    "日本へ行ったことがあります。",
    "にほんへいったことがあります。",
  ],
].map(([id, level, order, structure, explanation, text, reading], i) => ({
  id,
  level,
  order,
  title: structure,
  versions: [
    {
      id: `gv-${i + 1}`,
      version: 1,
      status: "PUBLISHED",
      structure,
      explanation,
      examples: [
        {
          text,
          reading,
          meaning:
            i === 0
              ? "Tôi là học sinh."
              : i === 1
                ? "Đây là sách của tôi."
                : "Tôi đã từng đến Nhật Bản.",
        },
      ],
      exercises: [
        {
          id: `gx-${i}-1`,
          kind: "choice",
          prompt:
            i === 0
              ? "わたし（　）学生です。"
              : i === 1
                ? "わたし（　）本です。"
                : "日本へ行ったこと（　）。",
          options:
            i < 2
              ? ["は", "の", "を", "に"]
              : ["があります", "です", "を", "に"],
          correct: i === 1 ? 1 : 0,
          explanation: "Chọn theo cấu trúc của bài học.",
        },
        {
          id: `gx-${i}-2`,
          kind: "star",
          prompt:
            i === 0
              ? "わたし __ ★ __ __。"
              : i === 1
                ? "これ __ ★ __ __。"
                : "日本 __ ★ __ __。",
          options:
            i === 0
              ? ["は", "学生", "です", "。"]
              : i === 1
                ? ["は", "わたしの", "本", "です"]
                : ["へ", "行ったこと", "が", "あります"],
          correct: 1,
          explanation: "Chọn thành phần đứng ở vị trí ★.",
        },
      ],
      source: "Tự soạn",
      reviewed: i === 0,
      publishedAt: "2026-12-08T08:00:00Z",
      ownerId: "cm",
    },
  ],
}));
