const reactImportGroupSpacing = {
  meta: {
    type: "layout",
    fixable: "whitespace",
    schema: [],
    messages: {
      reactGroup: "Separate React imports from other imports with a blank line.",
    },
  },
  create(context) {
    return {
      Program(program) {
        const imports = program.body.filter((node) => node.type === "ImportDeclaration")
        const lastReact = imports.filter((node) => node.source.value === "react").at(-1)
        if (!lastReact) {
          return
        }
        const next = imports[imports.indexOf(lastReact) + 1]
        const separatorLines = next && context.sourceCode.lines.slice(lastReact.loc.end.line, next.loc.start.line - 1)
        if (next && !separatorLines.some((line) => line.trim() === "")) {
          const gap = context.sourceCode.text.slice(lastReact.range[1], next.range[0])
          context.report({
            node: next,
            messageId: "reactGroup",
            fix: /^[ \t]*\r?\n[ \t]*$/.test(gap)
              ? (fixer) => fixer.insertTextBefore(next, gap.includes("\r\n") ? "\r\n" : "\n")
              : null,
          })
        }
      },
    }
  },
}

export default reactImportGroupSpacing
