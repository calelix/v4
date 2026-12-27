const publicFunctionsFirst = {
  meta: {
    type: "suggestion",
    schema: [],
    messages: {
      publicFirst: "Declare exported functions before private functions.",
    },
  },
  create(context) {
    return {
      Program(program) {
        const exportedNames = collectExportedNames(program.body)
        let seenPrivate = false

        for (const statement of program.body) {
          const exported = statement.type === "ExportNamedDeclaration" || statement.type === "ExportDefaultDeclaration"
          const declaration = exported ? statement.declaration : statement

          for (const node of functionNodes(declaration)) {
            if (exported || exportedNames.has(node.id?.name)) {
              if (seenPrivate) {
                context.report({ node, messageId: "publicFirst" })
              }
            } else {
              seenPrivate = true
            }
          }
        }
      },
    }
  },
}

export default publicFunctionsFirst

function collectExportedNames(statements) {
  const names = new Set()

  for (const statement of statements) {
    if (statement.type === "ExportDefaultDeclaration" && statement.declaration.type === "Identifier") {
      names.add(statement.declaration.name)
    }
    if (statement.type === "ExportNamedDeclaration" && statement.exportKind !== "type" && !statement.source) {
      for (const specifier of statement.specifiers) {
        if (specifier.exportKind !== "type" && specifier.local.type === "Identifier") {
          names.add(specifier.local.name)
        }
      }
    }
  }

  return names
}

function functionNodes(declaration) {
  if (declaration?.type === "FunctionDeclaration" && declaration.body) {
    return [declaration]
  }
  if (isFunctionExpression(declaration)) {
    return [declaration]
  }
  if (declaration?.type === "VariableDeclaration") {
    return declaration.declarations.filter(({ id, init }) => id.type === "Identifier" && isFunctionExpression(init))
  }

  return []
}

function isFunctionExpression(node) {
  return node?.type === "ArrowFunctionExpression" || node?.type === "FunctionExpression"
}
