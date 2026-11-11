import { GACHA_COST } from "@/lib/gacha";
import AvatarStudio from "@/components/avatar/AvatarStudio";

// 뽑기 → 중국풍 아바타 꾸미기. 보석(도장)으로 지역·민족 의상을 뽑아 입힌다.
export default function GachaPage() {
  return (
    <section className="space-y-4">
      <div>
        <h1 className="font-serif text-xl text-ink">아바타 꾸미기 · 衣橱</h1>
        <p className="mt-1 text-sm text-muted">
          모은 보석으로 상하이 치파오, 광둥 샹윈사, 묘족 은관, 경극 의상 같은 중국 각 지역·민족의 옷을 뽑아 내 아바타에 입혀요.
        </p>
      </div>
      <AvatarStudio cost={GACHA_COST} />
    </section>
  );
}
