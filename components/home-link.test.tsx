import {
  render,
  screen,
} from "@testing-library/react"
import {
  describe,
  expect,
  it,
} from "vitest"

import {
  HomeLink,
} from "./home-link"

describe("HomeLink", () => {
  it("links to the home page with the default label", () => {
    render(<HomeLink />)

    expect(
      screen
        .getByRole("link", {
          name: "집으로",
        })
        .getAttribute("href")
    ).toBe("/")
  })
})
