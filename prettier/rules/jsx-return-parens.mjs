import { doc } from "prettier"

const { group } = doc.builders

export function applyJsxReturnParens({ node, parent }, printed) {
  if (
    parent?.type === "ReturnStatement" &&
    (node.type === "JSXElement" || node.type === "JSXFragment") &&
    printed?.type === "group"
  ) {
    // Prettier adds JSX parentheses when its group breaks.
    return group(printed.contents, { id: printed.id, shouldBreak: true })
  }
  return printed
}
