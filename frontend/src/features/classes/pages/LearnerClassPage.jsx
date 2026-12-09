import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import {
  PageHeader,
  Card,
  Button,
  ButtonLink,
  AsyncPanel,
  InlineNotice,
} from "../../../shared/components/ui/Ui.jsx";
import { AssignmentList } from "../components/AssignmentList.jsx";
import { ActionConfirmationDialog } from "../../review-actions/index.js";
export function LearnerClassPage() {
  const { id } = useParams();
  const r = useResource("getClass", id, false);
  const { gateway } = useGateway();
  const navigate = useNavigate();
  const [leave, setLeave] = useState(false);
  const c = r.data;
  return (
    <>
      <PageHeader
        title={c?.name || "Lớp học của bạn"}
        description={c?.description}
      >
        <ButtonLink variant="secondary" to="/classes">
          Lớp đang tham gia
        </ButtonLink>
        {c && (
          <Button variant="tertiary" onClick={() => setLeave(true)}>
            Rời lớp
          </Button>
        )}
      </PageHeader>
      {c ? (
        <>
          <Card title={`Giáo viên: ${c.teacher?.name}`}>
            <p>{c.status}</p>
            {c.status === "ARCHIVED" && (
              <InlineNotice>
                Lớp đã lưu trữ. Bạn vẫn xem được kết quả cũ.
              </InlineNotice>
            )}
          </Card>
          <Card title="Bài giao">
            <AssignmentList assignments={c.assignments} />
          </Card>
        </>
      ) : (
        <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
      )}
      {leave && (
        <ActionConfirmationDialog
          title="Rời lớp học?"
          description="Bạn sẽ không còn truy cập lớp. Giáo viên vẫn giữ kết quả cũ với nhãn Đã rời lớp."
          onConfirm={() =>
            gateway.changeClass({ classId: id, action: "leave" })
          }
          onClose={(done) => {
            setLeave(false);
            if (done) navigate("/classes");
          }}
        />
      )}
    </>
  );
}
