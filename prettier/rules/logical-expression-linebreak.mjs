import { doc } from "prettier"

const { breakParent, group, line } = doc.builders
const expressionWrappers = new Set([
  "ParenthesizedExpression",
  "TSAsExpression",
  "TSNonNullExpression",
  "TSSatisfiesExpression",
  "TSTypeAssertion",
])

export function applyLogicalExpressionLinebreak(path, { filepath }, printed) {
  const { node } = path
  if (node.type !== "LogicalExpression" || (node.operator !== "&&" && node.operator !== "||")) {
    return printed
  }

  if (!/\.tsx?$/.test(filepath ?? "") || !hasEligibleContext(path) || !hasThreeOperands(node)) {
    return printed
  }

  if (printed?.type === "group") {
    return breakGroup(printed, node.operator)
  }

  // ESTree prints mixed logical operands as a parenthesized group.
  if (
    Array.isArray(printed) &&
    printed.length === 3 &&
    printed[0] === "(" &&
    printed[1]?.type === "group" &&
    printed[2] === ")"
  ) {
    return ["(", breakGroup(printed[1], node.operator), ")"]
  }

  // Tests of if and while statements are printed inside the statement's group.
  return [breakParent, group(breakInlineOperands(printed, node.operator), { shouldBreak: true })]
}

function hasEligibleContext(path) {
  let expression = path.node
  let depth = 0
  let parent = path.getParentNode(depth)

  while (parent?.type === "LogicalExpression" || expressionWrappers.has(parent?.type)) {
    expression = parent
    parent = path.getParentNode(++depth)
  }

  if (containsJsxOperand(expression)) {
    return false
  }

  switch (parent?.type) {
    case "VariableDeclarator": {
      return parent.init === expression
    }
    case "ReturnStatement": {
      return parent.argument === expression
    }
    case "IfStatement":
    case "WhileStatement":
    case "DoWhileStatement":
    case "ForStatement": {
      return parent.test === expression
    }
    case "ConditionalExpression": {
      return (
        parent.test === expression &&
        path.getParentNode(depth + 1)?.type !== "JSXExpressionContainer" &&
        !containsJsxOperand(parent)
      )
    }
    default: {
      return false
    }
  }
}

function containsJsxOperand(node) {
  if (expressionWrappers.has(node?.type)) {
    return containsJsxOperand(node.expression)
  }

  switch (node?.type) {
    case "LogicalExpression": {
      return containsJsxOperand(node.left) || containsJsxOperand(node.right)
    }
    case "ConditionalExpression": {
      return containsJsxOperand(node.consequent) || containsJsxOperand(node.alternate)
    }
    case "ArrayExpression": {
      return node.elements.some(containsJsxOperand)
    }
    case "JSXElement":
    case "JSXFragment": {
      return true
    }
    default: {
      return false
    }
  }
}

function hasThreeOperands(node) {
  return [node.left, node.right].some(
    (operand) => operand.type === "LogicalExpression" && operand.operator === node.operator
  )
}

function breakGroup(printed, operator) {
  return { ...printed, contents: breakInlineOperands(printed.contents, operator), break: true }
}

function breakInlineOperands(printed, operator) {
  if (!Array.isArray(printed)) {
    return printed
  }

  return printed.map((part) => {
    // ESTree normally keeps non-empty object and array operands beside the operator.
    if (Array.isArray(part) && part[0] === operator && Array.isArray(part[1]) && part[1][0] === " ") {
      return [operator, line, ...part[1].slice(1), ...part.slice(2)]
    }

    if (part?.type === "indent") {
      return { ...part, contents: breakInlineOperands(part.contents, operator) }
    }

    return part
  })
}
