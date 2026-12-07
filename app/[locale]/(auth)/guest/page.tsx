import GuestStart from './GuestStart'

export const metadata = { robots: { index: false } }

/** 로그인 화면 QR 이 가리키는 주소 */
export default function GuestPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <GuestStart />
    </main>
  )
}
