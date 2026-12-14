const classFunctions = new Set(["cn", "clsx", "cva"])
const classCache = new WeakMap()

function findVariable(context, node) {
  let scope = context.sourceCode.getScope(node)
  while (scope) {
    const variable = scope.set.get(node.name)
    if (variable) {
      return variable
    }
    scope = scope.upper
  }
}

function classFunction(context, node) {
  if (node.type !== "CallExpression" || node.callee.type !== "Identifier") {
    return undefined
  }
  const variable = findVariable(context, node.callee)
  if (!variable) {
    return classFunctions.has(node.callee.name) ? node.callee.name : undefined
  }
  const definition = variable.defs[0]
  if (variable.defs.length !== 1 || definition?.type !== "ImportBinding") {
    return undefined
  }
  const declaration = definition.parent
  const specifier = definition.node
  const source = declaration.source.value
  const imported = specifier.type === "ImportDefaultSpecifier" ? "default" : specifier.imported?.name
  if ((source === "cn" || source === "@/lib/utils") && imported === "cn") {
    return "cn"
  }
  if (source === "clsx" && (imported === "clsx" || imported === "default")) {
    return "clsx"
  }
  if (source === "class-variance-authority" && imported === "cva") {
    return "cva"
  }
  return undefined
}

function splitClasses(value) {
  return value.trim().split(/\s+/).filter(Boolean)
}

function parseClass(token) {
  const parts = []
  let start = 0
  let depth = 0
  let escaped = false
  for (let index = 0; index < token.length; index++) {
    const char = token[index]
    if (escaped) {
      escaped = false
    } else if (char === "\\") {
      escaped = true
    } else if (char === "[" || char === "(") {
      depth++
    } else if (char === "]" || char === ")") {
      depth--
    } else if (char === ":" && depth === 0) {
      parts.push(token.slice(start, index))
      start = index + 1
    }
  }
  const utility = token.slice(start).replace(/^!|!$/g, "")
  return { token, variants: parts, utility }
}

function propertyName(property) {
  if (property.type !== "Property" || property.computed) {
    return undefined
  }
  return property.key.type === "Identifier" ? property.key.name : property.key.value
}

function visitCvaConfig(node, visit) {
  if (node?.type !== "ObjectExpression") {
    return
  }
  for (const property of node.properties) {
    const name = propertyName(property)
    if (name === "variants" && property.value.type === "ObjectExpression") {
      for (const variant of property.value.properties) {
        if (variant.type !== "Property" || variant.value.type !== "ObjectExpression") {
          continue
        }
        for (const option of variant.value.properties) {
          if (option.type === "Property") {
            visit(option.value)
          }
        }
      }
    } else if (name === "compoundVariants" && property.value.type === "ArrayExpression") {
      for (const compound of property.value.elements) {
        if (compound?.type !== "ObjectExpression") {
          continue
        }
        for (const option of compound.properties) {
          if (propertyName(option) === "class" || propertyName(option) === "className") {
            visit(option.value)
          }
        }
      }
    }
  }
}

function visitClasses(context, node, report, seen) {
  if (!node) {
    return
  }
  if (node.type === "Literal" && typeof node.value === "string") {
    for (const token of splitClasses(node.value)) {
      report(node, token)
    }
  } else if (node.type === "TemplateLiteral") {
    for (let index = 0; index < node.quasis.length; index++) {
      let text = node.quasis[index].value.cooked ?? node.quasis[index].value.raw
      if (index > 0 && text && !/^\s/.test(text)) {
        text = text.replace(/^\S+/, "")
      }
      if (index < node.expressions.length && text && !/\s$/.test(text)) {
        text = text.replace(/\S+$/, "")
      }
      for (const token of splitClasses(text)) {
        report(node.quasis[index], token)
      }
      const before = node.quasis[index].value.raw
      const after = node.quasis[index + 1]?.value.raw
      if (after !== undefined && (!before || /\s$/.test(before)) && (!after || /^\s/.test(after))) {
        visitClasses(context, node.expressions[index], report, seen)
      }
    }
  } else if (node.type === "ConditionalExpression") {
    visitClasses(context, node.consequent, report, seen)
    visitClasses(context, node.alternate, report, seen)
  } else if (node.type === "LogicalExpression") {
    visitClasses(context, node.right, report, seen)
    if (node.operator !== "&&") {
      visitClasses(context, node.left, report, seen)
    }
  } else if (node.type === "ArrayExpression") {
    for (const element of node.elements) {
      visitClasses(context, element, report, seen)
    }
  } else if (node.type === "ObjectExpression") {
    for (const property of node.properties) {
      if (property.type === "Property" && !property.computed) {
        const key = property.key
        if (key.type === "Literal" && typeof key.value === "string") {
          visitClasses(context, key, report, seen)
        } else if (key.type === "Identifier") {
          report(key, key.name)
        }
      }
    }
  } else if (node.type === "Identifier") {
    const variable = findVariable(context, node)
    const definition = variable?.defs[0]
    const init = definition?.node.init
    if (
      variable?.defs.length === 1 &&
      definition.type === "Variable" &&
      definition.parent.kind === "const" &&
      definition.node.id.type === "Identifier" &&
      (init?.type === "Literal" || (init?.type === "TemplateLiteral" && init.expressions.length === 0))
    ) {
      visitClasses(context, init, report, seen)
    }
  } else if (classFunction(context, node)) {
    seen.add(node)
    if (classFunction(context, node) === "cva") {
      visitClasses(context, node.arguments[0], report, seen)
      visitCvaConfig(node.arguments[1], (value) => visitClasses(context, value, report, seen))
    } else {
      for (const argument of node.arguments) {
        visitClasses(context, argument, report, seen)
      }
    }
  } else if (node.type === "TSAsExpression" || node.type === "TSSatisfiesExpression") {
    visitClasses(context, node.expression, report, seen)
  }
}

export function tailwindRule(message, violates) {
  return {
    meta: { type: "suggestion", schema: [], messages: { invalid: message } },
    create(context) {
      const seen = new WeakSet()
      const report = (node, token) => {
        if (violates(parseClass(token))) {
          context.report({ node, messageId: "invalid", data: { token } })
        }
      }
      const inspect = (node) => {
        if (!node) {
          return
        }
        if (!classCache.has(node)) {
          const entries = []
          const calls = []
          visitClasses(context, node, (source, token) => entries.push([source, token]), {
            add: (call) => calls.push(call),
          })
          classCache.set(node, { entries, calls })
        }
        const { entries, calls } = classCache.get(node)
        for (const call of calls) {
          seen.add(call)
        }
        for (const [source, token] of entries) {
          report(source, token)
        }
      }
      return {
        JSXAttribute(node) {
          if (node.name.type !== "JSXIdentifier" || node.name.name !== "className") {
            return
          }
          const value = node.value?.type === "JSXExpressionContainer" ? node.value.expression : node.value
          inspect(value)
        },
        CallExpression(node) {
          if (!classFunction(context, node) || seen.has(node)) {
            return
          }
          inspect(node)
        },
      }
    },
  }
}
