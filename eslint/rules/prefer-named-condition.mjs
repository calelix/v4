const equalityOperators = new Set(["==", "===", "!=", "!=="])

const preferNamedCondition = {
  meta: {
    type: "suggestion",
    schema: [],
    messages: {
      namedCondition: "Extract this condition into a named boolean.",
    },
  },
  create(context) {
    const { sourceCode } = context
    const { program, esTreeNodeToTSNodeMap, getTypeAtLocation } = sourceCode.parserServices
    const checker = program?.getTypeChecker()

    function isNullable(node) {
      const type = getTypeAtLocation?.(node)

      return type && checker.getNonNullableType(type) !== type
    }

    function isNarrowingGuard(operand) {
      const node = unwrapNegation(operand)

      if (node.type === "BinaryExpression") {
        return (
          node.operator === "instanceof" ||
          node.operator === "in" ||
          (equalityOperators.has(node.operator) && [node.left, node.right].some(isNarrowingComparison))
        )
      }
      if (node.type !== "CallExpression") {
        return false
      }

      const { callee } = node
      if (
        callee.type === "MemberExpression" &&
        !callee.computed &&
        callee.object.type === "Identifier" &&
        callee.object.name === "Array" &&
        callee.property.name === "isArray"
      ) {
        return true
      }

      const signature = checker?.getResolvedSignature(esTreeNodeToTSNodeMap.get(node))

      return !!signature && !!checker.getTypePredicateOfSignature(signature)
    }

    function checkCondition({ test }) {
      if (!test) {
        return
      }

      const condition = unwrapNegation(test)
      const operands = [...logicalOperands(condition)]
      if (
        operands.length >= 3 &&
        !operands.every(isNamedOperand) &&
        !operands.some(isNarrowingGuard) &&
        !hasDependentAccess(condition, sourceCode, isNullable)
      ) {
        context.report({ node: test, messageId: "namedCondition" })
      }
    }

    return {
      IfStatement: checkCondition,
      WhileStatement: checkCondition,
      DoWhileStatement: checkCondition,
      ForStatement: checkCondition,
    }
  },
}

export default preferNamedCondition

function isBooleanChain(node) {
  return node.type === "LogicalExpression" && (node.operator === "&&" || node.operator === "||")
}

function* logicalOperands(node, operator) {
  if (isBooleanChain(node) && (!operator || node.operator === operator)) {
    yield* logicalOperands(node.left, operator)
    yield* logicalOperands(node.right, operator)
  } else {
    yield node
  }
}

function unwrapNegation(node) {
  while (node.type === "UnaryExpression" && node.operator === "!") {
    node = node.argument
  }

  return node.type === "ChainExpression" ? node.expression : node
}

function isNamedOperand(operand) {
  const { type } = unwrapNegation(operand)

  return type === "Identifier" || type === "MemberExpression"
}

function isNarrowingComparison(node) {
  return (
    (node.type === "UnaryExpression" && (node.operator === "typeof" || node.operator === "void")) ||
    (node.type === "Literal" && node.value === null) ||
    (node.type === "Identifier" && node.name === "undefined")
  )
}

function hasDependentAccess(node, sourceCode, isNullable) {
  if (!isBooleanChain(node)) {
    return false
  }

  const references = new Map()
  for (const operand of logicalOperands(node.left, node.operator)) {
    const guard = guardedReference(operand, node.operator === "&&")
    const key = referenceKey(guard, sourceCode)
    if (key) {
      references.set(key, guard)
    }
  }

  return (
    (references.size > 0 && accessesReference(node.right, references, sourceCode, isNullable)) ||
    hasDependentAccess(node.left, sourceCode, isNullable) ||
    hasDependentAccess(node.right, sourceCode, isNullable)
  )
}

function guardedReference(operand, truthy) {
  if (operand.type === "UnaryExpression" && operand.operator === "!") {
    return guardedReference(operand.argument, !truthy)
  }
  if (operand.type === "BinaryExpression" && operand.operator === (truthy ? "===" : "!==")) {
    const { left, right } = operand
    if (right.type === "Literal" && right.value !== null) {
      return optionalChainBase(left)
    }
    if (left.type === "Literal" && left.value !== null) {
      return optionalChainBase(right)
    }
  }
  if (truthy) {
    return operand.type === "ChainExpression" ? optionalChainBase(operand) : operand
  }
}

function optionalChainBase(node) {
  if (node.type !== "ChainExpression") {
    return
  }

  let base
  for (let part = node.expression; part.type === "MemberExpression" || part.type === "CallExpression";) {
    const receiver = part.object ?? part.callee
    if (part.optional) {
      base = receiver
    }
    part = receiver
  }

  return base
}

function accessesReference(node, references, sourceCode, isNullable) {
  if (/FunctionExpression$/.test(node.type)) {
    return false
  }
  if (node.type === "MemberExpression" && !node.optional && references.has(referenceKey(node.object, sourceCode))) {
    return true
  }
  if (
    node.type === "CallExpression" &&
    node.arguments.some((argument) => {
      const guard = references.get(referenceKey(argument, sourceCode))

      return guard && isNullable(guard) && !isNullable(argument)
    })
  ) {
    return true
  }

  return (sourceCode.visitorKeys[node.type] ?? []).some((key) => {
    const children = node[key]
    return Array.isArray(children)
      ? children.some((child) => child && accessesReference(child, references, sourceCode, isNullable))
      : children && accessesReference(children, references, sourceCode, isNullable)
  })
}

function referenceKey(node, sourceCode) {
  if (node?.type === "Identifier" || node?.type === "ThisExpression") {
    return sourceCode.getText(node)
  }
  if (
    node?.type === "MemberExpression" &&
    (!node.computed || node.property.type === "Identifier" || node.property.type === "Literal") &&
    referenceKey(node.object, sourceCode)
  ) {
    return sourceCode
      .getTokens(node)
      .map(({ value }) => value)
      .join(" ")
  }
}
