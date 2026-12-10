const statusMessages = {
  400: "Dữ liệu gửi lên chưa hợp lệ.",
  401: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn.",
  403: "Bạn không có quyền thực hiện thao tác này.",
  404: "Không tìm thấy nội dung yêu cầu.",
  409: "Trạng thái nội dung đã thay đổi. Hãy tải lại và thử lại.",
  413: "Tệp gửi lên vượt quá giới hạn cho phép.",
  415: "Định dạng gửi lên không được hỗ trợ.",
  422: "Yêu cầu chưa đáp ứng quy tắc nghiệp vụ.",
  429: "Có quá nhiều yêu cầu. Hãy thử lại sau.",
};

export class ApiRequestError extends Error {
  constructor(code, message, status) {
    super(message);
    this.name = "ApiRequestError";
    this.code = code;
    this.status = status;
  }
}

export function createHttpClient({
  baseUrl,
  getAccessToken,
  fetchImpl = globalThis.fetch,
} = {}) {
  if (!baseUrl)
    throw new ApiRequestError("api_configuration", "Thiếu VITE_API_BASE_URL.");
  if (typeof fetchImpl !== "function") {
    throw new ApiRequestError("api_configuration", "Fetch API không khả dụng.");
  }
  let apiBase;
  try {
    apiBase = new URL(baseUrl);
  } catch {
    throw new ApiRequestError(
      "api_configuration",
      "VITE_API_BASE_URL phải là URL hợp lệ.",
    );
  }
  if (
    !["http:", "https:"].includes(apiBase.protocol) ||
    apiBase.username ||
    apiBase.password ||
    apiBase.search ||
    apiBase.hash
  )
    throw new ApiRequestError(
      "api_configuration",
      "VITE_API_BASE_URL phải dùng HTTP(S), không chứa thông tin đăng nhập, query hoặc fragment.",
    );

  return async function request(
    path,
    {
      method = "GET",
      query,
      body,
      authRequired = false,
      idempotencyKey,
    } = {},
  ) {
    let token;
    if (authRequired) {
      try {
        token = await getAccessToken?.();
      } catch {
        throw new ApiRequestError(
          "auth_provider_error",
          "Không thể lấy Bearer token từ auth provider.",
        );
      }
      if (typeof token !== "string" || !token.trim()) {
        throw new ApiRequestError(
          "auth_provider_unavailable",
          "API cần Bearer token. Auth provider chưa được nối.",
        );
      }
    }

    const url = new URL(
      path.replace(/^\/+/, ""),
      `${apiBase.href.replace(/\/+$/, "")}/`,
    );
    if (query instanceof URLSearchParams) {
      query.forEach((value, key) => url.searchParams.append(key, value));
    } else if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== null)
          url.searchParams.set(key, String(value));
      }
    }

    const headers = new Headers({ Accept: "application/json" });
    if (token) headers.set("Authorization", `Bearer ${token}`);
    if (body !== undefined) headers.set("Content-Type", "application/json");
    if (idempotencyKey) headers.set("Idempotency-Key", idempotencyKey);

    let response;
    try {
      response = await fetchImpl(url, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiRequestError(
        "network_error",
        "Không thể kết nối Backend. Hãy kiểm tra mạng và thử lại.",
      );
    }

    if (!response.ok) {
      throw new ApiRequestError(
        `http_${response.status}`,
        statusMessages[response.status] ||
          "Yêu cầu không thành công. Hãy thử lại sau.",
        response.status,
      );
    }
    if (response.status === 204) return undefined;

    try {
      return await response.json();
    } catch {
      throw new ApiRequestError(
        "invalid_api_response",
        "Backend trả về response không hợp lệ.",
        response.status,
      );
    }
  };
}
