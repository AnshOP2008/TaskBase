/**
 * Strip code fences / prose around model JSON output and parse safely.
 * Reused by every AI server function so we never trust raw markdown.
 */
export function cleanAIJson(raw: string): string {
  let s = raw.trim();
  // Strip ```json ... ``` or ``` ... ```
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) s = fence[1].trim();
  // Trim prose before first { or [
  const firstObj = s.indexOf("{");
  const firstArr = s.indexOf("[");
  let start = -1;
  if (firstObj === -1) start = firstArr;
  else if (firstArr === -1) start = firstObj;
  else start = Math.min(firstObj, firstArr);
  if (start > 0) s = s.slice(start);
  // Trim prose after last } or ]
  const lastObj = s.lastIndexOf("}");
  const lastArr = s.lastIndexOf("]");
  const end = Math.max(lastObj, lastArr);
  if (end !== -1 && end < s.length - 1) s = s.slice(0, end + 1);
  return s.trim();
}

export function parseAIJson<T = unknown>(raw: string): T {
  const cleaned = cleanAIJson(raw);
  return JSON.parse(cleaned) as T;
}
