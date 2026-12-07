// 넓은 PC 화면의 오른쪽 빈 공간에 두는 광고 배너 — 직접 만든 '중국 인생 게임'으로 연결(새 탭).
// 본문 폭 1280px + 배너 140px(좌우 대칭 여백)이 들어가는 1536px 이상(125% 배율의 1920 화면 포함)에서 보이고, 1600px 이상에서는 140px 크기로 본문 옆에 둔다.
// 이미지를 바꾸려면 public/ads/china-life-game.webp (280×840) 를 교체한다.

const GAME_URL = "https://china-life-game-hsk-100.vercel.app/game/index.html";

export default function GameBanners() {
  return (
    <a
      href={GAME_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed right-2 top-1/2 z-20 hidden h-[360px] w-[120px] -translate-y-1/2 overflow-hidden rounded-xl2 border border-hairline min-[1536px]:block min-[1600px]:right-[calc(50%-792px)] min-[1600px]:h-[420px] min-[1600px]:w-[140px] print:!hidden"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- 크기가 고정된 작은 정적 이미지 */}
      <img src="/ads/china-life-game.webp" alt="광고: 중국 인생 게임 하러 가기 (새 탭)" width={140} height={420} loading="lazy" className="h-full w-full object-cover" />
      <span aria-hidden className="absolute right-1 top-1 rounded bg-black/50 px-1 text-[10px] text-white">
        광고
      </span>
    </a>
  );
}

/** 휴대폰·태블릿·좁은 PC 용 가로 배너 — 오른쪽 세로 배너가 안 보이는 폭에서만 학습 홈에 나온다. */
export function GameBannerInline() {
  return (
    <a
      href={GAME_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="relative flex h-24 items-stretch overflow-hidden rounded-xl2 border border-hairline bg-surface min-[1536px]:hidden print:!hidden"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- 세로 배너 이미지의 인물 부분만 잘라 쓴다 */}
      <img src="/ads/china-life-game.webp" alt="" width={280} height={840} loading="lazy" className="w-24 shrink-0 object-cover object-[center_47%]" />
      <span className="flex min-w-0 flex-1 flex-col justify-center break-keep px-3">
        <span className="text-[15px] font-extrabold text-ink">중국 인생 게임</span>
        <span className="mt-0.5 text-[12.5px] leading-snug text-bodytx">이제, 다른 인생을 살아보세요!</span>
        <span className="mt-1 text-[12.5px] font-bold text-seal">게임 하러 가기 ›</span>
      </span>
      <span className="absolute right-1 top-1 rounded bg-black/50 px-1 text-[10px] text-white">광고</span>
    </a>
  );
}
