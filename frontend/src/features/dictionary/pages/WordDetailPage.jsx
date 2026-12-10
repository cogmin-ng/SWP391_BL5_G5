import { useParams } from "react-router-dom";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import {
  PageHeader,
  AsyncPanel,
  ButtonLink,
} from "../../../shared/components/ui/Ui.jsx";
import { DictionaryDetail } from "../components/DictionaryDetail.jsx";
export function WordDetailPage() {
  const { id } = useParams();
  const { user } = useGateway();
  const resource = useResource("getItem", id, "word");
  return (
    <>
      <PageHeader
        title={
          resource.data ? `Từ vựng · ${resource.data.text}` : "Chi tiết từ vựng"
        }
      >
        <ButtonLink variant="secondary" to="/dictionary">
          Về tra cứu
        </ButtonLink>
      </PageHeader>
      {resource.data ? (
        <DictionaryDetail entry={resource.data} user={user} />
      ) : (
        <AsyncPanel
          {...resource}
          message={resource.error}
          onRetry={resource.reload}
        />
      )}
    </>
  );
}
