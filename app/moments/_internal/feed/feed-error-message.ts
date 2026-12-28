import type {
  MomentView,
} from "../photos"

export function feedErrorMessage(view: MomentView) {
  return view === "grid" ? "사진을 불러오지 못했습니다." : "기록을 불러오지 못했습니다."
}
