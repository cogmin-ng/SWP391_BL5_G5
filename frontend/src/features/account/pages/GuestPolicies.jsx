import { Link } from "react-router-dom";
import { Card, PageHeader } from "../../../shared/components/ui/Ui.jsx";

export function TermsNotice() {
  return (
    <>
      <PageHeader title="Điều khoản sử dụng" description="Áp dụng cho bản thử nghiệm Komorebi đang được trình bày." />
      <Card title="Phạm vi sử dụng">
        <p>Komorebi mô phỏng việc học tiếng Nhật N5–N4, luyện thi và quản lý lớp học. Kết quả mẫu dùng để làm quen với giao diện và không phải kết quả thi JLPT chính thức.</p>
        <p>Chỉ nhập dữ liệu thử nghiệm và sử dụng nội dung theo <Link to="/credits">giấy phép của từng nguồn</Link>. Dữ liệu tạo trong phiên có thể mất khi tải lại hoặc đổi kịch bản.</p>
        <p>Xem thêm <Link to="/privacy">Chính sách bảo mật</Link> để biết thông tin nào được lưu trên trình duyệt.</p>
      </Card>
    </>
  );
}

export function PrivacyNotice() {
  return (
    <>
      <PageHeader title="Chính sách bảo mật" description="Cách bản thử nghiệm Komorebi xử lý dữ liệu trên trình duyệt." />
      <Card title="Dữ liệu phiên thử nghiệm">
        <p>Dữ liệu nhập, tiến độ và kết quả thử được giữ trong bộ nhớ của trang. Tùy chọn Giữ trạng thái đăng nhập chỉ lưu mã tài khoản mẫu có sẵn và hạn khôi phục tối đa 7 ngày trên thiết bị. Mật khẩu không được lưu vào mục ghi nhớ này.</p>
        <p>Đăng xuất, đặt lại hoặc đổi kịch bản sẽ xóa thông tin ghi nhớ. Bạn cũng có thể xóa dữ liệu trang trong cài đặt trình duyệt.</p>
        <p>Google và OTP trên bản này là mô phỏng. Hãy dùng địa chỉ và dữ liệu thử khi trải nghiệm. Xem <Link to="/terms">Điều khoản sử dụng</Link> để biết phạm vi của bản thử nghiệm.</p>
      </Card>
    </>
  );
}
