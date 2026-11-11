// 误 동반자 단계 그림 — 씨앗(해바라기 씨) → 새싹 → 어린 줄기 → 해바라기. 이모지 대신 쓰는 작은 SVG.
export default function CompanionGlyph({ stage, size = 28 }: { stage: number; size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden>
      {stage <= 1 && (
        // 해바라기 씨: 물방울 모양 + 검정·흰 줄무늬
        <g transform="rotate(-25 16 16)">
          <path d="M16 3 C22 8 23 18 16 29 C9 18 10 8 16 3 Z" fill="#2b2421" />
          <path d="M16 5 C17.5 11 17.5 21 16 27 M12.8 9 C12.6 15 13.4 21 15 26 M19.2 9 C19.4 15 18.6 21 17 26" stroke="#efe6d2" strokeWidth="1.1" fill="none" strokeLinecap="round" />
          <path d="M16 3 C19.5 6 21 9 21.6 12" stroke="#5a4a40" strokeWidth="0.8" fill="none" />
        </g>
      )}
      {stage === 2 && (
        // 새싹
        <g>
          <ellipse cx="16" cy="27" rx="9" ry="3" fill="#a07a52" />
          <path d="M16 27 V15" stroke="#4f9a4a" strokeWidth="2" strokeLinecap="round" />
          <path d="M16 17 C10 17 7 13 7 9 C12 9 15 12 16 17 Z" fill="#6cc05f" />
          <path d="M16 15 C21 15 25 11 25 7 C20 7 17 10 16 15 Z" fill="#7fd26f" />
        </g>
      )}
      {stage === 3 && (
        // 꽃봉오리가 올라온 줄기
        <g>
          <ellipse cx="16" cy="28" rx="9" ry="2.6" fill="#a07a52" />
          <path d="M16 28 V8" stroke="#4f9a4a" strokeWidth="2" strokeLinecap="round" />
          <path d="M16 22 C10 22 7 18 7 15 C12 15 15 18 16 22 Z M16 18 C22 18 25 14 25 11 C20 11 17 14 16 18 Z" fill="#6cc05f" />
          <circle cx="16" cy="7" r="3.6" fill="#8bc34a" />
          <path d="M13 6 Q16 2 19 6" fill="#f2c230" />
        </g>
      )}
      {stage >= 4 && (
        // 활짝 핀 해바라기
        <g>
          <path d="M16 31 V20" stroke="#4f9a4a" strokeWidth="2" />
          {Array.from({ length: 12 }, (_, i) => (
            <ellipse key={i} cx="16" cy="5.5" rx="2.4" ry="5" fill="#f2c230" transform={`rotate(${i * 30} 16 13)`} />
          ))}
          <circle cx="16" cy="13" r="5" fill="#6b4329" />
          <circle cx="14.5" cy="11.5" r="0.8" fill="#8a5a3b" />
          <circle cx="17.5" cy="14" r="0.8" fill="#8a5a3b" />
        </g>
      )}
    </svg>
  );
}
