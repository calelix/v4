export function applyTypeImportFirst(node, options) {
  if (
    !options.filepath?.endsWith(".tsx") ||
    node?.type !== "ImportDeclaration" ||
    /\/[/\*]/.test(options.originalText.slice(options.locStart(node), options.locStart(node.source)))
  ) {
    return
  }
  const named = node.specifiers.filter((specifier) => specifier.type === "ImportSpecifier")
  if (named.length < 2) {
    return
  }
  const types = named.filter((specifier) => specifier.importKind === "type")
  const values = named.filter((specifier) => specifier.importKind !== "type")
  let index = 0
  const ordered = [...types, ...values]
  node.specifiers = node.specifiers.map((specifier) =>
    specifier.type === "ImportSpecifier" ? ordered[index++] : specifier
  )
}
