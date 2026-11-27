/** 클래스 이름 합치기 — 데이터(lib/data.ts)와 무관한 순수 유틸 */
export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}
