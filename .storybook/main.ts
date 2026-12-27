import {
  defineMain,
} from "@storybook/nextjs-vite/node"
import tailwindcss from "@tailwindcss/vite"
import {
  mergeConfig,
} from "vite"

export default defineMain({
  framework: "@storybook/nextjs-vite",
  addons: ["@storybook/addon-themes"],
  stories: ["../stories/**/*.stories.@(ts|tsx)", "../components/**/*.stories.@(ts|tsx)"],
  features: {
    backgrounds: false,
  },
  viteFinal: (config) =>
    mergeConfig(config, {
      plugins: [tailwindcss()],
    }),
})
