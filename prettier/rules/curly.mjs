import { createBlock } from "../utils/block.mjs"

export function applyCurly(node, options) {
  switch (node.type) {
    case "IfStatement": {
      node.consequent = withBraces(node.consequent, options)
      if (node.alternate && node.alternate.type !== "IfStatement") {
        node.alternate = withBraces(node.alternate, options)
      }
      break
    }
    case "ForStatement":
    case "ForInStatement":
    case "ForOfStatement":
    case "WhileStatement":
    case "DoWhileStatement": {
      node.body = withBraces(node.body, options)
      break
    }
  }
}

function withBraces(statement, { locStart, locEnd }) {
  if (statement.type === "BlockStatement") {
    return statement
  }

  return createBlock([statement], { locStart, locEnd })
}
