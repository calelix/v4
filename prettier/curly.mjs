export function applyCurly(node, options) {
  switch (node.type) {
    case "IfStatement": {
      node.consequent = withBraces(node.consequent, options)
      if (node.alternate && node.alternate.type !== "IfStatement") {
        node.alternate = withBraces(node.alternate, options)
      }
      break
    }
    case "ForStatement":
    case "ForInStatement":
    case "ForOfStatement":
    case "WhileStatement":
    case "DoWhileStatement": {
      node.body = withBraces(node.body, options)
      break
    }
    case "SwitchStatement": {
      for (const branch of node.cases) {
        if (canWrapCase(branch, node.cases, options.getVisitorKeys)) {
          const { consequent } = branch
          moveCaseLabelComments(branch, options)
          branch.consequent = [createBlock(consequent, options)]
        }
      }
      break
    }
  }
}

function withBraces(statement, { locStart, locEnd }) {
  if (statement.type === "BlockStatement") {
    return statement
  }

  return createBlock([statement], { locStart, locEnd })
}

function createBlock(statements, { locStart, locEnd }) {
  const start = locStart(statements[0])
  const end = locEnd(statements[statements.length - 1])
  return { type: "BlockStatement", body: statements, start, end, range: [start, end] }
}

function canWrapCase(branch, cases, getVisitorKeys) {
  const { consequent, test } = branch
  if (consequent.length === 0 || (consequent.length === 1 && consequent[0].type === "BlockStatement")) {
    return false
  }

  const bindingNames = new Set()
  for (const statement of consequent) {
    if (!hasCaseScopedDeclaration(statement)) {
      continue
    }
    if (statement.type !== "VariableDeclaration" || (statement.kind !== "let" && statement.kind !== "const")) {
      return false
    }
    for (const { id } of statement.declarations) {
      if (id.type !== "Identifier") {
        return false
      }
      bindingNames.add(id.name)
    }
  }
  if (bindingNames.size === 0) {
    return true
  }

  bindingNames.add("eval")
  return !cases.some((candidate) =>
    mentionsBinding(candidate === branch ? test : candidate, bindingNames, getVisitorKeys)
  )
}

function moveCaseLabelComments(branch, { locStart, locEnd }) {
  const [first] = branch.consequent
  const labelComments = []
  for (const node of [branch.test, branch]) {
    if (!node?.comments) {
      continue
    }
    node.comments = node.comments.filter((comment) => {
      if (comment.leading || locEnd(comment) > locStart(first)) {
        return true
      }
      comment.leading = true
      comment.trailing = false
      labelComments.push(comment)
      return false
    })
  }
  if (labelComments.length > 0) {
    first.comments = [...labelComments, ...(first.comments ?? [])]
  }
}

function mentionsBinding(node, names, getVisitorKeys) {
  if (node == null) {
    return false
  }
  if ((node.type === "Identifier" || node.type === "JSXIdentifier") && names.has(node.name)) {
    return true
  }
  return getVisitorKeys(node).some((key) => {
    const child = node[key]
    return Array.isArray(child)
      ? child.some((item) => mentionsBinding(item, names, getVisitorKeys))
      : mentionsBinding(child, names, getVisitorKeys)
  })
}

function hasCaseScopedDeclaration(statement) {
  if (statement.type === "VariableDeclaration") {
    return statement.kind !== "var"
  }
  if (statement.type === "LabeledStatement") {
    return hasCaseScopedDeclaration(statement.body)
  }
  return statement.type.endsWith("Declaration") || statement.type === "TSDeclareFunction"
}
