import { useParams } from "react-router-dom";
import { useResource } from "../../../shared/hooks/useResource.js";
import {
  PageHeader,
  Card,
  ButtonLink,
  AsyncPanel,
} from "../../../shared/components/ui/Ui.jsx";
export function TeacherProfilePage() {
  const { id } = useParams();
  const r = useResource("teacherDirectory");
  const t = r.data?.find((t) => t.id === id);
  return (
    <>
      <PageHeader title={t?.name || "Hồ sơ giáo viên"}>
        <ButtonLink to="/teachers" variant="secondary">
          Về bảng giáo viên
        </ButtonLink>
      </PageHeader>
      {t ? (
        <Card title="Cùng học tiếng Nhật">
          {[
            ["experience", "Kinh nghiệm"],
            ["certificate", "Chứng chỉ"],
            ["specialty", "Chuyên môn"],
            ["region", "Khu vực"],
          ].map(
            ([key, label]) =>
              t[key] && (
                <section key={key}>
                  <h3>{label}</h3>
                  <p>{t[key]}</p>
                </section>
              ),
          )}
          {t.contact && /^(https?:|mailto:)/.test(t.contact) && (
            <a href={t.contact} target="_blank" rel="noreferrer">
              Mở kênh liên hệ bên ngoài ↗
            </a>
          )}
          <p>
            <small>
              Chỉ hiển thị các trường giáo viên chọn công khai. Không có chat
              hoặc thanh toán trong ứng dụng.
            </small>
          </p>
        </Card>
      ) : (
        <AsyncPanel
          status={r.data ? "unavailable" : r.status}
          message={r.error || "Hồ sơ không tồn tại hoặc đã bị tạm ngưng."}
          onRetry={r.reload}
        />
      )}
    </>
  );
}
