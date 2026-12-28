let nextId = 0

export function createPixelVariables(element: HTMLElement) {
  const attribute = `data-pixel-variables-${nextId++}`
  const document = element.ownerDocument
  let sheet: CSSStyleSheet | undefined
  let rule: CSSStyleRule | undefined

  if ("adoptedStyleSheets" in document && typeof CSSStyleSheet !== "undefined") {
    sheet = new CSSStyleSheet()
    sheet.insertRule(`[${attribute}] {}`)
    rule = sheet.cssRules[0] as CSSStyleRule
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
    element.setAttribute(attribute, "")
  }

  return {
    set(name: `--${string}`, value: number) {
      if (Number.isFinite(value)) {
        rule?.style.setProperty(name, `${value}px`)
      }
    },
    clear(name: `--${string}`) {
      rule?.style.removeProperty(name)
    },
    dispose() {
      element.removeAttribute(attribute)
      if (sheet) {
        document.adoptedStyleSheets = document.adoptedStyleSheets.filter((entry) => entry !== sheet)
      }
    },
  }
}
