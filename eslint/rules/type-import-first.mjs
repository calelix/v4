const typeImportFirst = {
  meta: {
    type: "layout",
    schema: [],
    messages: {
      typeFirst: "Place inline type specifiers before value specifiers.",
    },
  },
  create(context) {
    return {
      ImportDeclaration(declaration) {
        let seenValue = false
        for (const specifier of declaration.specifiers) {
          if (specifier.type !== "ImportSpecifier") {
            continue
          }
          if (specifier.importKind === "type") {
            if (seenValue) {
              context.report({ node: specifier, messageId: "typeFirst" })
              break
            }
          } else {
            seenValue = true
          }
        }
      },
    }
  },
}

export default typeImportFirst
