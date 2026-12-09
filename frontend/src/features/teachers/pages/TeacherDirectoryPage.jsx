import { useState } from "react";
import { useResource } from "../../../shared/hooks/useResource.js";
import {
  PageHeader,
  Card,
  ButtonLink,
  AsyncPanel,
  BrowseGrid,
  StatusBadge,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
export function TeacherDirectoryPage() {
  const r = useResource("teacherDirectory");
  const [region, setRegion] = useState("");
  const [specialty, setSpecialty] = useState("");
  const teachers =
    r.data?.filter(
      (t) =>
        (t.region || "").toLowerCase().includes(region.toLowerCase()) &&
        (t.specialty || "").toLowerCase().includes(specialty.toLowerCase()),
    ) || [];
  return (
    <>
      <PageHeader
        title="Tìm một người đồng hành"
        description="Giáo viên chia sẻ kinh nghiệm và thông tin họ chọn công khai. Liên hệ qua kênh ngoài ứng dụng."
      />
      <div className={ui.filters}>
        <FormField
          label="Khu vực"
          value={region}
          onChange={(e) => setRegion(e.target.value)}
        />
        <FormField
          label="Chuyên môn"
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
        />
      </div>
      {r.data ? (
        <BrowseGrid rows={teachers} searchableText={(teacher) => teacher.name}
          label="Tìm theo tên giáo viên" emptyMessage="Không có giáo viên phù hợp.">
            {(t) => (
              <Card key={t.id}>
                <StatusBadge>{t.specialty || "Giáo viên"}</StatusBadge>
                <h2>{t.name}</h2>
                <p>{t.experience}</p>
                <p>{t.region}</p>
                <ButtonLink to={`/teachers/${t.id}`} variant="secondary">
                  Xem hồ sơ
                </ButtonLink>
              </Card>
            )}
        </BrowseGrid>
      ) : (
        <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
      )}
    </>
  );
}
