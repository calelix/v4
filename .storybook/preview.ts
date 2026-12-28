import addonThemes, {
  withThemeByClassName,
} from "@storybook/addon-themes"
import {
  definePreview,
} from "@storybook/nextjs-vite"

import "../app/_internal/globals.css"
import {
  fontVariableClasses,
} from "@/app/_internal/fonts"

const withPreviewTheme = withThemeByClassName({
  themes: {
    light: "light",
    dark: "dark",
  },
  defaultTheme: "light",
  parentSelector: "html",
})

const preview = definePreview({
  addons: [addonThemes()],
  beforeAll() {
    const root = document.documentElement
    root.classList.add(...fontVariableClasses)

    return () => root.classList.remove(...fontVariableClasses)
  },
  decorators: [(Story, context) => (context.parameters.themes?.disable ? Story() : withPreviewTheme(Story, context))],
  parameters: {
    nextjs: {
      appDirectory: true,
    },
  },
})

export default preview
