import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { Button } from "@/components/ui/button"

describe("Button", () => {
  it("calls onClick once when clicked", () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Save</Button>)

    screen.getByRole("button", { name: "Save" }).click()

    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it("ignores clicks when disabled", () => {
    const onClick = vi.fn()
    render(
      <Button disabled onClick={onClick}>
        Save
      </Button>
    )

    screen.getByRole("button", { name: "Save" }).click()

    expect(onClick).not.toHaveBeenCalled()
  })
})
