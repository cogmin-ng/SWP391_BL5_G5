import { useState } from "react";
import { useMatch, useParams, useSearchParams } from "react-router-dom";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import {
  PageHeader,
  Card,
  Button,
  ButtonLink,
  AsyncPanel,
  DataTable,
  StatusBadge,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { AssignmentList } from "../components/AssignmentList.jsx";
import { Gradebook } from "../components/Gradebook.jsx";
import { TeacherClassTabs } from "../components/TeacherClassTabs.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { ClassFormDialog } from "../components/ClassFormDialog.jsx";
import { ActionConfirmationDialog } from "../../review-actions/index.js";
export function TeacherClassPage() {
  const { id } = useParams();
  const assignments = useMatch("/teacher/classes/:id/assignments");
  const gradebook = useMatch("/teacher/classes/:id/gradebook");
  const [params, setParams] = useSearchParams();
  const r = useResource("getClass", id, true);
  const { gateway } = useGateway();
  const [edit, setEdit] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const c = r.data;
  const base = `/teacher/classes/${id}`;
  const requestedAssignment = params.get("assignment");
  const assignmentId = c?.assignments.some((a) => a.id === requestedAssignment)
    ? requestedAssignment : "";
  function request(action, userId) {
    setConfirm({ action, userId });
  }
  return (
    <>
      <PageHeader title={assignments ? "Bài giao của lớp" : gradebook ? "Bảng điểm lớp" : c?.name || "Quản lý lớp"}
        description={assignments || gradebook ? c?.name : c?.description}>
        <ButtonLink variant="secondary" to="/teacher/classes">
          Về danh sách lớp
        </ButtonLink>
        {c && !assignments && !gradebook && (
          <Button onClick={() => setEdit(true)} variant="secondary">
            Sửa thông tin
          </Button>
        )}
      </PageHeader>
      {c && <TeacherClassTabs classId={id} />}
      {c ? (
        assignments ? (
          <Card title="Danh sách bài giao">
            {c.status === "ACTIVE" && <ButtonLink to={`${base}/assignments/new`}>Giao bài mới</ButtonLink>}
            <AssignmentList assignments={c.assignments} classId={id} />
          </Card>
        ) : gradebook ? (
          <>
            <FormField label="Lọc theo bài giao" as="select" value={assignmentId}
              options={[
                { value: "", label: "Tất cả bài" },
                ...c.assignments.map((a) => ({ value: a.id, label: a.title })),
              ]}
              onChange={(event) => setParams(event.target.value ? { assignment: event.target.value } : {})} />
            <Gradebook key={assignmentId} classId={id} assignmentId={assignmentId} />
          </>
        ) : (
        <>
          <Card title="Mã tham gia">
            <p>
              <code className={ui.big}>{c.code}</code>
            </p>
            <div className={ui.row}>
              <StatusBadge>{c.status}</StatusBadge>
              <Button variant="secondary" onClick={() => request("rotate")}>
                Đổi mã tham gia
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  request(c.status === "ACTIVE" ? "archive" : "restore")
                }
              >
                {c.status === "ACTIVE" ? "Lưu trữ lớp" : "Khôi phục lớp"}
              </Button>
            </div>
          </Card>
          <Card title="Tổng quan hoạt động">
            <p>{c.members.filter((member) => member.status === "ACTIVE").length} học viên đang học · {c.assignments.filter((a) => a.status === "OPEN").length} bài đang mở.</p>
            <div className={ui.row}>
              <ButtonLink to={`${base}/assignments`}>Xem bài giao</ButtonLink>
              <ButtonLink to={`${base}/gradebook`} variant="secondary">Xem bảng điểm lớp</ButtonLink>
            </div>
          </Card>
          <Card title="Học viên">
            <DataTable
              caption="Thành viên và học viên đã rời"
              rows={c.members.map((m) => ({ ...m, id: m.userId }))}
              columns={[
                { key: "name", label: "Học viên" },
                {
                  key: "status",
                  label: "Trạng thái",
                  render: (m) =>
                    m.status === "ACTIVE" ? "Đang học" : "Đã rời lớp",
                },
                {
                  key: "action",
                  label: "Thao tác",
                  render: (m) =>
                    m.status === "ACTIVE" ? (
                      <Button
                        variant="tertiary"
                        onClick={() => request("remove", m.userId)}
                      >
                        Xóa khỏi lớp
                      </Button>
                    ) : m.blocked ? (
                      <Button
                        variant="tertiary"
                        onClick={() => request("unblock", m.userId)}
                      >
                        Bỏ chặn
                      </Button>
                    ) : (
                      <span>Không bị chặn</span>
                    ),
                },
              ]}
            />
          </Card>
        </>)
      ) : (
        <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
      )}
      {edit && <ClassFormDialog classInfo={c} onClose={() => setEdit(false)} />}
      {confirm && (
        <ActionConfirmationDialog
          title={
            {
              archive: "Lưu trữ lớp?",
              restore: "Khôi phục lớp?",
              rotate: "Đổi mã tham gia?",
              remove: "Xóa học viên khỏi lớp?",
              unblock: "Bỏ chặn học viên?",
            }[confirm.action]
          }
          description={
            {
              archive: "Mọi bài OPEN sẽ CLOSED; bài chưa nộp chuyển MISSED.",
              restore: "Lớp hoạt động trở lại. Bài đã CLOSED không mở lại.",
              rotate: "Mã cũ sẽ hết hiệu lực.",
              remove:
                "Học viên mất quyền thấy lớp và không tự vào lại cho tới khi bỏ chặn.",
              unblock:
                "Chỉ cho phép tự tham gia lại; không thêm thành viên tự động.",
            }[confirm.action]
          }
          onConfirm={() => gateway.changeClass({ classId: id, ...confirm })}
          onClose={() => setConfirm(null)}
        />
      )}
    </>
  );
}
