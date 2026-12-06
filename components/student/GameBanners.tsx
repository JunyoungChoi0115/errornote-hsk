// 넓은 PC 화면의 오른쪽 빈 공간에 두는 광고 배너 — 직접 만든 '중국 인생 게임'으로 연결(새 탭).
// 본문 폭 1280px + 배너 140px(좌우 대칭 여백)이 들어가는 1600px 이상에서만 보인다.
// 이미지를 바꾸려면 public/ads/china-life-game.webp (280×840) 를 교체한다.

const GAME_URL = "https://china-life-game.vercel.app/game/index.html";

export default function GameBanners() {
  return (
    <a
      href={GAME_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed right-[calc(50%-792px)] top-1/2 z-20 hidden h-[420px] w-[140px] -translate-y-1/2 overflow-hidden rounded-xl2 border border-hairline min-[1600px]:block print:!hidden"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- 크기가 고정된 작은 정적 이미지 */}
      <img src="/ads/china-life-game.webp" alt="광고: 중국 인생 게임 하러 가기 (새 탭)" width={140} height={420} loading="lazy" className="h-full w-full object-cover" />
      <span aria-hidden className="absolute right-1 top-1 rounded bg-black/50 px-1 text-[10px] text-white">
        광고
      </span>
    </a>
  );
}
