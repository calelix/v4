import {
  useTheme,
} from "next-themes"

import preview from "@/.storybook/preview"
import {
  Button,
} from "@/components/ui/button"

import {
  ThemeProvider,
} from "./theme-provider"

function ThemeStatus() {
  const {
    resolvedTheme,
    setTheme,
  } = useTheme()
  const isDark = resolvedTheme === "dark"

  const toggleTheme = () => {
    setTheme(isDark ? "light" : "dark")
  }

  return (
    <div className="grid justify-items-start gap-3 rounded-lg border bg-card p-4 text-card-foreground">
      <p role="status" className="text-sm font-semibold">
        현재 테마 {isDark ? "다크" : "라이트"}
      </p>
      <p className="text-sm text-muted-foreground">
        미리보기에 포커스를 두고 <kbd>D</kbd> 키를 누르면 테마가 바뀝니다.
      </p>
      <Button onClick={toggleTheme}>테마 전환</Button>
    </div>
  )
}

const meta = preview.meta({
  title: "Components/Theme Provider",
  component: ThemeProvider,
  parameters: {
    layout: "centered",
    themes: {
      disable: true,
    },
  },
})

export const Default = meta.story({
  beforeEach() {
    const {
      classList,
      style,
    } = document.documentElement
    const hadLight = classList.contains("light")
    const hadDark = classList.contains("dark")
    const colorScheme = style.getPropertyValue("color-scheme")
    const colorSchemePriority = style.getPropertyPriority("color-scheme")

    return () => {
      classList.toggle("light", hadLight)
      classList.toggle("dark", hadDark)
      style.setProperty("color-scheme", colorScheme, colorSchemePriority)
    }
  },
  render: () => (
    <ThemeProvider
      storageKey="storybook-theme-provider"
      scriptProps={{
        type: "text/plain",
      }}
    >
      <ThemeStatus />
    </ThemeProvider>
  ),
})
