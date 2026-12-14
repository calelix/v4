function changesDeclarationScope(statement) {
  if (statement.type === "LabeledStatement") {
    return changesDeclarationScope(statement.body)
  }
  if (statement.type === "VariableDeclaration") {
    return statement.kind !== "var"
  }
  return statement.type.endsWith("Declaration")
}

const switchCaseBraces = {
  meta: {
    type: "layout",
    fixable: "code",
    schema: [],
    messages: { missingBraces: "Wrap the switch case body in a single block." },
  },
  create(context) {
    return {
      SwitchCase(node) {
        const statements = node.consequent
        if (statements.length === 0 || (statements.length === 1 && statements[0].type === "BlockStatement")) {
          return
        }
        context.report({
          node,
          messageId: "missingBraces",
          fix: statements.some(changesDeclarationScope)
            ? null
            : (fixer) => [fixer.insertTextBefore(statements[0], "{"), fixer.insertTextAfter(statements.at(-1), "}")],
        })
      },
    }
  },
}

export default switchCaseBraces
