export function isMockMode() {
  return process.env.USE_MOCK_MODE !== "false";
}

export function getOpenAiModel() {
  return process.env.OPENAI_MODEL || "gpt-4o-mini";
}

export function getBaseUrl() {
  return process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
}
