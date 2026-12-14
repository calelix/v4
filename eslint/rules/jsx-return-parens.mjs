const jsxReturnParens = {
  meta: {
    type: "layout",
    fixable: "code",
    schema: [],
    messages: { missingParens: "Wrap returned JSX in parentheses." },
  },
  create(context) {
    const source = context.sourceCode
    return {
      ReturnStatement(node) {
        const jsx = node.argument
        if (!jsx || (jsx.type !== "JSXElement" && jsx.type !== "JSXFragment")) {
          return
        }
        if (source.getTokenBefore(jsx)?.value === "(" && source.getTokenAfter(jsx)?.value === ")") {
          return
        }
        context.report({
          node: jsx,
          messageId: "missingParens",
          fix: (fixer) => [fixer.insertTextBefore(jsx, "("), fixer.insertTextAfter(jsx, ")")],
        })
      },
    }
  },
}

export default jsxReturnParens
