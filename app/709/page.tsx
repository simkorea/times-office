import type { Metadata } from "next";
import FriendOffice from "@/components/FriendOffice";

/**
 * 위시현 님(@wisihyeon7) 전용 초대 뷰.
 * 내부 업무 메뉴·수치는 이 라우트에 포함하지 않고, 공개 데이터만 렌더링한다.
 */
export const metadata: Metadata = {
  title: "타임즈 오피스 · 709호 (위시현 님 초대 뷰)",
  description:
    "위시현 님 초대 뷰 · 공유 범위: 친한 사이 — 타임즈 오피스 709호 게임형 오피스 맵",
  robots: { index: false, follow: false },
};

export default function Page709() {
  return <FriendOffice />;
}
