import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
import {
  PageHeader,
  Card,
  AsyncPanel,
  Button,
  ButtonLink,
  StatusBadge,
  InlineNotice,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { formatDate } from "../../../shared/utils/formatDate.js";
export function NotificationsPage() {
  const r = useResource("notifications");
  const { gateway } = useGateway();
  const action = useAction();
  return (
    <>
      <PageHeader
        title="Những điều mới dành cho bạn"
        description="Thông báo cá nhân. Quyền truy cập nội dung được kiểm lại khi mở."
      />
      <Card>
        {r.data ? (
          r.data.length ? (
            r.data.map((n) => (
              <article className={ui.listRow} key={n.id}>
                <div>
                  <StatusBadge>{n.read ? "Đã đọc" : "Chưa đọc"}</StatusBadge>
                  <h2>{n.message}</h2>
                  <small>{formatDate(n.createdAt)}</small>
                </div>
                <div className={ui.row}>
                  <ButtonLink to={n.to} variant="secondary">
                    Mở nội dung
                  </ButtonLink>
                  {!n.read && (
                    <Button
                      variant="tertiary"
                      isBusy={action.busy}
                      onClick={() => action.run(() => gateway.markRead(n.id))}
                    >
                      Đánh dấu đã đọc
                    </Button>
                  )}
                </div>
              </article>
            ))
          ) : (
            <AsyncPanel status="empty" message="Bạn chưa có thông báo." />
          )
        ) : (
          <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
        )}
        <InlineNotice error>{action.error}</InlineNotice>
      </Card>
    </>
  );
}
