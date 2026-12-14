const componentCache = new WeakMap()
const interfaceCache = new WeakMap()
const functionTypes = new Set(["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"])

function containsJSX(context, root) {
  const visit = (node) => {
    if (node.type === "JSXElement" || node.type === "JSXFragment") {
      return true
    }
    if (
      node.type === "ReturnStatement" &&
      node.argument?.type === "CallExpression" &&
      node.argument.callee.type === "Identifier" &&
      node.argument.callee.name === "useRender"
    ) {
      return true
    }
    if (
      node.type === "CallExpression" &&
      node.callee.type === "MemberExpression" &&
      !node.callee.computed &&
      node.callee.property.type === "Identifier" &&
      node.callee.property.name === "map"
    ) {
      return node.arguments.some((argument) => argument.type === "ArrowFunctionExpression" && visit(argument.body))
    }
    if (node !== root && functionTypes.has(node.type)) {
      return false
    }
    return (context.sourceCode.visitorKeys[node.type] ?? []).some((key) => {
      const child = node[key]
      return Array.isArray(child) ? child.some((item) => item && visit(item)) : child && visit(child)
    })
  }
  return visit(root)
}

export function componentFunction(node) {
  let value = node.init
  if (value?.type === "CallExpression" && value.arguments.length > 0) {
    const callee = value.callee
    const name =
      callee.type === "Identifier"
        ? callee.name
        : callee.type === "MemberExpression" &&
            !callee.computed &&
            callee.object.type === "Identifier" &&
            callee.object.name === "React" &&
            callee.property.type === "Identifier"
          ? callee.property.name
          : undefined
    if (name === "memo" || name === "forwardRef") {
      value = value.arguments[0]
    }
  }
  return value?.type === "ArrowFunctionExpression" || value?.type === "FunctionExpression" ? value : undefined
}

export function isComponent(context, node) {
  if (componentCache.has(node)) {
    return componentCache.get(node)
  }
  let result = false
  if (node.type === "FunctionDeclaration") {
    result = Boolean(node.id && /^[A-Z]/.test(node.id.name) && containsJSX(context, node.body))
  } else if (node.type === "VariableDeclarator" && node.id.type === "Identifier" && /^[A-Z]/.test(node.id.name)) {
    const fn = componentFunction(node)
    result = Boolean(fn && containsJSX(context, fn.body))
  }
  componentCache.set(node, result)
  return result
}

export function enclosingComponent(context, node) {
  return context.sourceCode.getAncestors(node).findLast((ancestor) => isComponent(context, ancestor))
}

export function isDirectlyInsideComponent(context, node, owner) {
  const nearestFunction = context.sourceCode.getAncestors(node).findLast((ancestor) => functionTypes.has(ancestor.type))
  return (
    nearestFunction === owner || (owner?.type === "VariableDeclarator" && nearestFunction === componentFunction(owner))
  )
}

export function componentVisitors(context, callback) {
  return {
    FunctionDeclaration(node) {
      if (isComponent(context, node)) {
        const statement = node.parent.type.startsWith("Export") ? node.parent : node
        callback(node, node, statement)
      }
    },
    VariableDeclarator(node) {
      if (isComponent(context, node)) {
        const declaration = node.parent
        const statement = declaration.parent.type.startsWith("Export") ? declaration.parent : declaration
        callback(node, componentFunction(node), statement)
      }
    },
  }
}

export function propsInterface(context, fn) {
  const annotation = fn.params[0]?.typeAnnotation?.typeAnnotation
  if (annotation?.type !== "TSTypeReference" || annotation.typeName.type !== "Identifier") {
    return undefined
  }
  const program = context.sourceCode.ast
  if (!interfaceCache.has(program)) {
    const interfaces = new Map()
    for (const statement of program.body) {
      const declaration = statement.type === "ExportNamedDeclaration" ? statement.declaration : statement
      if (declaration?.type === "TSInterfaceDeclaration" && !interfaces.has(declaration.id.name)) {
        interfaces.set(declaration.id.name, declaration)
      }
    }
    interfaceCache.set(program, interfaces)
  }
  return interfaceCache.get(program).get(annotation.typeName.name)
}
