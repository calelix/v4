const originalFetch = globalThis.fetch

const latestItems = [
  {
    date: "2026-01-03",
    text: "창가에 놓인 귤을 나누어 먹었다.",
  },
  {
    date: "2026-01-03",
    text: "눈이 그친 골목을 천천히 걸었다.",
  },
  ...Array.from(
    {
      length: 18,
    },
    (_, index) => ({
      date: `2025-12-${String(31 - index).padStart(2, "0")}`,
      text:
        index === 0
          ? "오래된 책을 펼쳐 읽다가 잊고 있던 문장을 다시 만났다. 창밖으로는 조용히 비가 내렸고 따뜻한 차가 식을 때까지 그 자리에 앉아 있었다."
          : `한 해를 돌아보며 적은 가상의 기록 ${index + 1}`,
    })
  ),
]
const olderItems = [
  {
    date: "2025-12-13",
    text: "연말을 앞두고 책상을 정리했다.",
  },
  {
    date: "2024-12-31",
    text: "한 해의 마지막 저녁에 따뜻한 국을 끓였다.",
  },
  {
    date: "2024-12-30",
    text: "오래된 사진을 정리했다.",
  },
]
const olderCursor = btoa(JSON.stringify(["older", "2025-12-14", 0]))
const newerCursor = btoa(JSON.stringify(["newer", "2025-12-13", 0]))
const staleCursor = btoa(JSON.stringify(["older", "2000-01-01", 0]))

globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input)

  if (url.origin !== "https://diary.test") {
    return originalFetch(input, init)
  }

  const method = init?.method ?? (input instanceof Request ? input.method : "GET")

  if (method.toUpperCase() !== "GET" || url.pathname !== "/api/diary/entries") {
    return Response.json(
      {
        error: "Not found.",
      },
      {
        status: 404,
      }
    )
  }

  const cursor = url.searchParams.get("cursor")

  if (
    cursor !== null &&
    cursor !== olderCursor &&
    cursor !== newerCursor &&
    cursor !== staleCursor
  ) {
    return Response.json(
      {
        error: "Invalid cursor.",
      },
      {
        status: 400,
      }
    )
  }

  const isOlder = cursor === olderCursor

  if (cursor === staleCursor) {
    return Response.json({
      items: [],
      newerCursor: null,
      olderCursor: null,
    })
  }

  return Response.json({
    items: isOlder ? olderItems : latestItems,
    newerCursor: isOlder ? newerCursor : null,
    olderCursor: isOlder ? null : olderCursor,
  })
}

export {}
