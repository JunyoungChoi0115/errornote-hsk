import { headers } from 'next/headers'
import { getLocale } from 'next-intl/server'
import QRCode from 'qrcode'
import { txFor } from '@/lib/ui-i18n'
import { isGuestLoginEnabled } from '@/lib/guest'

/** 로그인 화면 오른쪽 위 QR — 휴대폰으로 찍으면 /guest 에서 임시 학생 계정으로 들어간다. */
export default async function GuestQr() {
  if (!isGuestLoginEnabled()) return null
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host')
  if (!host) return null
  const proto = h.get('x-forwarded-proto') ?? 'https'
  const svg = await QRCode.toString(`${proto}://${host}/guest`, { type: 'svg', margin: 2 })
  const tx = txFor(await getLocale())

  return (
    // 휴대폰에서는 자기 화면을 찍을 수 없으니 숨긴다
    <aside className="absolute right-4 top-4 hidden w-36 rounded-xl border border-hairline bg-surface p-2.5 text-center md:block">
      <div
        role="img"
        aria-label={tx('게스트 체험 QR 코드', 'Guest access QR code', '游客体验二维码')}
        className="overflow-hidden rounded-lg bg-white [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <p className="mt-2 break-keep text-xs font-semibold leading-snug text-ink">
        {tx('휴대폰으로 게스트 체험 (12시간)', 'Scan to try as a guest (12 hours)', '手机扫码游客体验（12小时）')}
      </p>
    </aside>
  )
}
