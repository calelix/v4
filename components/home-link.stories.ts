import preview from "@/.storybook/preview"

import {
  HomeLink,
} from "./home-link"

const meta = preview.meta({
  title: "Components/Home Link",
  component: HomeLink,
  parameters: {
    layout: "centered",
  },
})

export const Default = meta.story({})

export const NotFoundPage = meta.story({
  args: {
    children: "잠시 쉬어가기",
    "aria-label": "잠시 쉬어가기, 홈으로",
  },
})
