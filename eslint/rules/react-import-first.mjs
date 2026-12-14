const reactImportFirst = {
  meta: {
    type: "layout",
    schema: [],
    messages: {
      reactFirst: "Place React imports before other imports, preserving side-effect import order.",
    },
  },
  create(context) {
    return {
      Program(program) {
        const imports = program.body.filter((node) => node.type === "ImportDeclaration")
        const reactImports = imports.filter((node) => node.source.value === "react")
        if (reactImports.length === 0) {
          return
        }
        const firstReact = reactImports[0]
        const lastReact = reactImports.at(-1)
        const importInterruptsReact = imports.some(
          (node) =>
            node.source.value !== "react" &&
            node.range[0] < lastReact.range[0] &&
            (node.specifiers.length > 0 || node.range[0] > firstReact.range[0])
        )
        if (importInterruptsReact) {
          context.report({ node: lastReact, messageId: "reactFirst" })
        }
      },
    }
  },
}

export default reactImportFirst
