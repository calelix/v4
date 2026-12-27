import { doc } from "prettier"

const { group, indent, softline } = doc.builders

export function applyMultilineBraces(node, options, printed) {
  if (!/\.tsx?$/.test(options.filepath ?? "")) {
    return printed
  }

  if (
    ((node.type === "ObjectPattern" || node.type === "ObjectExpression") && node.properties.length > 0) ||
    (node.type === "TSTypeLiteral" && node.members.length > 0) ||
    (node.type === "TSInterfaceBody" && node.body.length > 0) ||
    node.type === "TSMappedType"
  ) {
    return forceBreak(printed)
  }

  if (node.type === "ImportDeclaration" && node.specifiers.some((specifier) => specifier.type === "ImportSpecifier")) {
    return breakNamedImports(printed, options.trailingComma)
  }

  return printed
}

function forceBreak(printed) {
  if (Array.isArray(printed) && printed[0] === "(" && printed.at(-1) === ")") {
    return [printed[0], forceBreak(printed[1]), ...printed.slice(2)]
  }

  return printed?.type === "group" ? { ...printed, break: true } : group(printed, { shouldBreak: true })
}

function breakNamedImports(printed, trailingComma) {
  // ESTree prints the specifiers separately from the source and import attributes.
  const specifiers = printed[3]

  if (!Array.isArray(specifiers)) {
    return printed
  }

  const named = specifiers.at(-1)
  const multilineNamed = breakNamedSpecifiers(named, trailingComma)

  return printed.with(3, [...specifiers.slice(0, -1), multilineNamed])
}

function breakNamedSpecifiers(named, trailingComma) {
  // ESTree prints an uncommented, single named import without a group.
  if (Array.isArray(named) && named[0] === "{" && named[4] === "}") {
    const specifier = named[2]
    const comma = trailingComma === "none" ? "" : ","

    return group(["{", indent([softline, specifier, comma]), softline, "}"], { shouldBreak: true })
  }

  return named?.type === "group" ? forceBreak(named) : named
}
