-- ============================================================================
-- 보안 보강: SECURITY DEFINER 함수를 비로그인(anon) 사용자가 호출하지 못하게 막는다.
-- 원래 함수들은 "auth.uid() 가 있으면 본인만" 검사하므로, 비로그인(auth.uid() = null)
-- 호출은 검사를 건너뛰어 남의 XP·스트릭·화폐를 바꿀 수 있었다(Supabase 보안 점검 지적).
-- 서버(cron 등)는 service_role 로 호출하므로 영향 없음.
-- ============================================================================
revoke execute on function public.add_xp(uuid, int) from anon, public;
revoke execute on function public.touch_streak(uuid) from anon, public;
revoke execute on function public.award_currency(uuid, int, int) from anon, public;
revoke execute on function public.record_dex_encounter(uuid, text) from anon, public;
revoke execute on function public.record_dex_graduation(uuid, text) from anon, public;
revoke execute on function public.grant_weekly_streak_protector(uuid) from anon, public;
revoke execute on function public.consume_streak_protector(uuid) from anon, public;
revoke execute on function public.advance_error_type_streak(uuid, text, boolean) from anon, public;
revoke execute on function public.pull_gacha(uuid, int) from anon, public;
revoke execute on function public.add_league_points(uuid, uuid, date, int) from anon, public;
revoke execute on function public.ensure_personal_class(uuid) from anon, authenticated, public;
revoke execute on function public.refresh_corpus_rating_stats(uuid) from anon, public;
revoke execute on function public.increment_corpus_download(uuid) from anon, public;
revoke execute on function public.contribute_class_goal(uuid, text) from anon, public;
revoke execute on function public.get_league_standings(uuid, date) from anon, public;
revoke execute on function public.get_public_mistake_feed(int) from anon, public;
revoke execute on function public.handle_new_user() from anon, authenticated, public;
revoke execute on function public.on_profile_created_personal_class() from anon, authenticated, public;
grant execute on function public.ensure_personal_class(uuid) to service_role;
grant execute on function public.refresh_corpus_rating_stats(uuid) to service_role, authenticated;
