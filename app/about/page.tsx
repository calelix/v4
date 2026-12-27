import {
  PaperFold,
} from "@/components/paper-fold"

export const metadata = {
  title: "이곳을 꾸린 이야기 | JGPARK",
}

export default function AboutPage() {
  return (
    <main className="ps-5 pe-11 sm:ps-8 sm:pe-13 lg:px-12 xl:px-16">
      <div className="relative mx-auto flex min-h-svh w-full max-w-4xl flex-col text-foreground">
        <article className="flex flex-1 flex-col">
          <h1 className="mt-8 mb-4 text-left font-emphasis text-xl font-semibold tracking-normal text-balance break-keep text-foreground sm:mt-12 sm:mb-6 md:mb-4 lg:mt-16 lg:mb-6 xl:mt-22 max-md:landscape:mt-4 max-md:landscape:mb-3">
            이곳을 꾸린 이야기
          </h1>
          <div className="space-y-5 wrap-anywhere break-keep *:leading-7 *:text-foreground/85 dark:*:text-foreground">
            <p>저만의 공간이 있었으면 좋겠다고 생각했습니다.</p>
            <p>
              따스한 햇살이 드는 곳에 누워 쉬기도 하고, 저녁에는 혼자 간단히 술을 한잔하기도 하고, 마음이 내킬 때면
              노트북을 펼쳐 작업을 할 수 있는 그런 공간이요.
            </p>
            <p>
              그러려면 아무래도 집이 한 채 있어야 할 것 같은데, 당장 집을 마련하기는 어려우니 웹에 저만의 공간을 만들어
              보기로 했습니다.
            </p>
            <p>
              이곳을 꾸리는 일은 생각보다 재미있습니다. 글꼴을 고르고, 글자의 크기와 간격을 조절하고, 이리저리 배치를
              바꿔 봅니다. 한참을 들여다보다가 결국 처음으로 되돌려 놓는 일도 종종 있어요.
            </p>
            <p>
              이곳에서는 그날그날의 감정을 기록하거나 머릿속에 맴도는 생각들을 글로 옮기며 시간을 보냅니다. 시간이 한참
              흐른 뒤에 제가 다시 읽어 보려고요.
            </p>
            <p>
              누군가 이곳에 들러 제가 쓴 글을 읽고 가도 좋고, 아무도 읽지 않아도 좋습니다. 실제 집이었다면 누군가
              찾아왔을 때 혼자만의 시간을 보내기는 어려웠을 텐데, 이곳에서는 그럴 걱정이 없어요.
            </p>
            <p>
              아직 이곳저곳 손보고 싶은 곳이 많습니다. 당분간은 이곳을 꾸리는 재미로 꽤 많은 시간을 보낼 것 같습니다.
            </p>
          </div>
          <p className="mt-10 text-right font-emphasis text-base leading-7 font-semibold break-keep text-foreground sm:leading-8">
            박종광﹒JGPARK
          </p>
        </article>
        <PaperFold href="/" />
      </div>
    </main>
  )
}
