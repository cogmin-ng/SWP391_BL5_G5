import { useParams } from "react-router-dom";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import {
  PageHeader,
  AsyncPanel,
  ButtonLink,
} from "../../../shared/components/ui/Ui.jsx";
import { DictionaryDetail } from "../components/DictionaryDetail.jsx";
export function CharacterDetailPage() {
  const { id } = useParams();
  const { user } = useGateway();
  const resource = useResource("getItem", id);
  return (
    <>
      <PageHeader
        title={
          resource.data ? `Khám phá chữ ${resource.data.text}` : "Chi tiết chữ"
        }
      >
        <ButtonLink variant="secondary" to={resource.data?.kind === "kana" ? "/kana" : "/dictionary"}>
          {resource.data?.kind === "kana" ? "Về bảng Kana" : "Về tra cứu"}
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
