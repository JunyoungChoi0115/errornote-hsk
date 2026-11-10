import { getTranslations } from "next-intl/server";
import TranslateCompare from "./TranslateCompare";
import AiOffNotice from "@/components/student-ui/AiOffNotice";
import { isAiConfigured } from "@/lib/ai-available";

export default async function TranslatePage() {
  // 무료 모드(AI 키 없음): 버튼 대신 안내
  if (!isAiConfigured()) return <AiOffNotice title="번역 비교" />
  const t = await getTranslations("pages.student.translate");
  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-lg font-bold text-ink">{t("title")}</h1>
        <p className="mt-1 text-xs text-muted">{t("subtitle")}</p>
      </div>
      <TranslateCompare />
    </section>
  );
}
