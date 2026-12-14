import { enclosingComponent, isComponent, isDirectlyInsideComponent } from "../utils/component.mjs"

const componentLocalArrowFunction = {
  meta: {
    type: "suggestion",
    schema: [],
    messages: { localFunction: "Declare component-local functions as arrow functions." },
  },
  create(context) {
    return {
      FunctionDeclaration(node) {
        const owner = enclosingComponent(context, node)
        if (!isComponent(context, node) && owner && isDirectlyInsideComponent(context, node, owner)) {
          context.report({ node, messageId: "localFunction" })
        }
      },
      VariableDeclarator(node) {
        if (node.init?.type !== "FunctionExpression" || isComponent(context, node)) {
          return
        }
        const owner = enclosingComponent(context, node)
        if (owner && isDirectlyInsideComponent(context, node, owner)) {
          context.report({ node, messageId: "localFunction" })
        }
      },
    }
  },
}
export default componentLocalArrowFunction
