// 서버 전용: 문항 은행(public/hsk-practice-data/questions.json)을 함수 번들에 포함해 읽는다.
// (Vercel 함수에서는 public 폴더를 파일로 읽을 수 없어 import 로 싣는다.)
import bankJson from '@/public/hsk-practice-data/questions.json'
import type { QuestionBank } from './types'

export const SERVER_BANK = bankJson as unknown as QuestionBank
