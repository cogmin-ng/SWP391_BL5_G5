import {
  ButtonLink,
  StatusBadge,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { formatDate } from "../../../shared/utils/formatDate.js";
export function AssignmentList({ assignments, classId }) {
  return assignments.length ? (
    assignments.map((a) => (
      <div className={ui.listRow} key={a.id}>
        <div>
          <h3>{a.title}</h3>
          <p>
            {a.type === "exam"
              ? "Đề JLPT"
              : a.type === "grammar"
                ? "Bộ ngữ pháp"
                : "Bộ chữ"}{" "}
            · Hạn {formatDate(a.deadline)}
          </p>
          <StatusBadge>{a.status}</StatusBadge>
          {a.submission && (
            <StatusBadge>
              {a.submission.status}
              {a.submission.isLate ? " · Trễ" : ""}
            </StatusBadge>
          )}
        </div>
        <ButtonLink
          variant="secondary"
          to={classId ? `/teacher/classes/${classId}/assignments/${a.id}` : `/assignments/${a.id}`}
        >
          Xem bài giao
        </ButtonLink>
      </div>
    ))
  ) : (
    <p>Chưa có bài giao.</p>
  );
}
