import {
  PageHeader,
  Card,
  InlineNotice,
} from "../../../shared/components/ui/Ui.jsx";
export function CreditsPage() {
  return (
    <>
      <PageHeader
        title="Những nguồn nuôi dưỡng việc học"
        description="Nguồn dữ liệu, tài nguyên và giới hạn sử dụng của bản prototype."
      />
      <Card title="Nội dung đang dùng trong V3">
        <p>
          Chữ, nghĩa Việt, câu ví dụ, câu hỏi và phần giải thích hiện là mẫu tự
          biên soạn / AI hỗ trợ để kiểm tra giao diện; chưa phải bộ dữ liệu
          N5–N4 đã được nhóm kiểm duyệt.
        </p>
        <p>
          Không sao chép đề JLPT thật, giáo trình có bản quyền, mã nguồn hoặc
          thương hiệu HanziCozy. Minh họa được vẽ bằng SVG trong source.
        </p>
        <h2>Nguồn nét viết</h2>
        <p>
          Thứ tự nét và đường hướng dẫn sử dụng dữ liệu{" "}
          <a href="https://kanjivg.tagaini.net/">KanjiVG</a> của Ulrich Apel và
          các cộng tác viên, theo giấy phép{" "}
          <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>.
          Komorebi trích đường nét theo thứ tự gốc và đánh dấu điểm bắt đầu trên khung viết.
        </p>
        <h2>Nguồn phát âm Kana</h2>
        <p>
          Bản thu của <a href="https://funjapaneselearning.com/">FUN Japanese Learning</a>,
          do Arsalan Anwari tập hợp trong{" "}
          <a href="https://huggingface.co/datasets/arsalan-anwari/kana-sounds">Kana Sounds</a>,
          theo giấy phép{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
          Các tệp MP3 được dùng nguyên bản.
        </p>
        <h2>Nguồn dự kiến theo requirement</h2>
        <ul>
          <li>
            JMdict, KANJIDIC2: cách đọc, nghĩa và dữ liệu từ điển; chưa nhập
            dataset.
          </li>
          <li>JmdictFurigana: furigana; chưa nhập dataset.</li>
          <li>Tatoeba: ví dụ có ghi nguồn; chưa nhập dataset.</li>
        </ul>
        <p>
          Cần kiểm phiên bản giấy phép, ghi công và nghĩa vụ chia sẻ dữ liệu sửa
          đổi trước khi nhập các bộ dữ liệu; requirement ghi các nguồn CC BY-SA.
          Không tuyên bố đã hoàn tất nghĩa vụ dữ liệu chưa sử dụng.
        </p>
        <h2>Typography</h2>
        <p>
          Geist và Noto Sans JP được khai báo qua Google Fonts; khi không có
          mạng sẽ dùng sans-serif hệ thống. Chưa self-host WOFF2.
        </p>
        <h2>Ảnh trang chủ</h2>
        <p>Ảnh văn hóa và phong cảnh dùng theo <a href="https://unsplash.com/license">giấy phép Unsplash</a>.</p>
        <ul>
          <li><a href="https://images.unsplash.com/photo-1522383225653-ed111181a951">Hoa anh đào</a></li>
          <li><a href="https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e">Phố cổ Kyoto</a></li>
          <li><a href="https://images.unsplash.com/photo-1545569341-9eb8b30979d9">Mái chùa lúc hoàng hôn</a></li>
        </ul>
        <InlineNotice>
          Komorebi không liên kết với Japan Foundation, JEES hoặc tổ chức kỳ thi
          JLPT. Điểm trong ứng dụng là điểm luyện tập.
        </InlineNotice>
        <p>
          <small>
            Quyền công khai trang nguồn cho Guest được giữ theo route đề xuất;
            còn chờ xác nhận OPEN-02.
          </small>
        </p>
      </Card>
    </>
  );
}
