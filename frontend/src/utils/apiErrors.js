export function getApiErrorMessage(error, fallback) {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (!Array.isArray(detail)) return fallback;

  const messages = detail
    .map((item) => {
      if (typeof item === "string") return item;
      if (typeof item?.msg !== "string") return "";

      const message = item.msg.replace(/^Value error, /, "");
      const location = Array.isArray(item.loc) ? item.loc : [];
      const field = location.at(-1);
      return field && field !== "body"
        ? `${String(field).replaceAll("_", " ")}: ${message}`
        : message;
    })
    .filter(Boolean);

  return messages.length ? messages.join(" ") : fallback;
}
