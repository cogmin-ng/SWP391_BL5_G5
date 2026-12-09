import { useState } from "react";
import { useResource } from "../../../shared/hooks/useResource.js";
import {
  PageHeader,
  Button,
  AsyncPanel,
} from "../../../shared/components/ui/Ui.jsx";
import { JoinClassDialog } from "../components/JoinClassDialog.jsx";
import { ClassWorkspace } from "../components/ClassWorkspace.jsx";
export function JoinedClassesPage() {
  const r = useResource("listClasses", false);
  const [join, setJoin] = useState(false);
  return (
    <>
      <PageHeader
        title="Những lớp bạn đang học"
        description="Đồng hành cùng giáo viên và những chặng học chung."
      >
        <Button onClick={() => setJoin(true)}>Tham gia bằng mã</Button>
      </PageHeader>
      {r.data ? (
        <ClassWorkspace classes={r.data} />
      ) : (
        <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
      )}
      {join && <JoinClassDialog onClose={() => setJoin(false)} />}
    </>
  );
}
