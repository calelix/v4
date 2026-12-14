function hasInlineHandler(expression) {
  if (expression.type === "ArrowFunctionExpression" || expression.type === "FunctionExpression") {
    return true
  }
  if (expression.type === "ConditionalExpression") {
    return hasInlineHandler(expression.consequent) || hasInlineHandler(expression.alternate)
  }
  if (expression.type === "LogicalExpression") {
    return hasInlineHandler(expression.left) || hasInlineHandler(expression.right)
  }
  return false
}

const noInlineEventHandlers = {
  meta: { type: "suggestion", schema: [], messages: { inline: "Declare event handlers separately from JSX." } },
  create(context) {
    return {
      JSXAttribute(node) {
        const expression = node.value?.type === "JSXExpressionContainer" && node.value.expression
        if (
          node.name.type === "JSXIdentifier" &&
          /^on[A-Z]/.test(node.name.name) &&
          expression &&
          hasInlineHandler(expression)
        ) {
          context.report({ node, messageId: "inline" })
        }
      },
    }
  },
}
export default noInlineEventHandlers
