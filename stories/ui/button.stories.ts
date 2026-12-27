import preview from "@/.storybook/preview"

import {
  Button,
} from "@/components/ui/button"

const meta = preview.meta({
  title: "UI/Button",
  component: Button,
  parameters: {
    layout: "centered",
  },
  args: {
    children: "Continue",
    variant: "default",
    size: "default",
    disabled: false,
  },
  argTypes: {
    children: {
      control: "text",
    },
    variant: {
      control: "select",
      options: ["default", "outline", "secondary", "ghost", "destructive", "link"],
    },
    size: {
      control: "select",
      options: ["xs", "sm", "default", "lg"],
    },
    disabled: {
      control: "boolean",
    },
  },
})

export const Default = meta.story({})

export const Outline = meta.story({
  args: {
    variant: "outline",
  },
})

export const Disabled = meta.story({
  args: {
    disabled: true,
  },
})
