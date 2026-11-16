import { createServerClient } from "@/lib/supabase";
import AdminMessageList from "./AdminMessageList";

// 홈 맨 위 — 아직 읽지 않은 운영자 쪽지(알림함에도 같이 들어 있음)
export default async function AdminMessageBanner({ userId }: { userId: string }) {
  const { data } = await createServerClient()
    .from("in_app_notifications")
    .select("id, title, body, link_url, created_at")
    .eq("user_id", userId)
    .eq("type", "admin_message")
    .is("read_at", null)
    .order("created_at", { ascending: false })
    .limit(3);
  const items = (data ?? []) as { id: string; title: string; body: string; link_url: string | null; created_at: string }[];
  if (!items.length) return null;
  return <AdminMessageList items={items} />;
}
