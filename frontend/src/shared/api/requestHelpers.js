export function pathId(value) {
  if (typeof value !== "string" || !value)
    throw new TypeError("API ID must be a non-empty string.");
  return encodeURIComponent(value);
}

export function requiredReason(reason) {
  if (typeof reason !== "string" || !reason.trim())
    throw new TypeError("A reason is required by the API contract.");
  return { reason };
}
