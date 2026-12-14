import { enclosingComponent, isComponent } from "../utils/component.mjs"

const noNestedComponents = {
  meta: { type: "suggestion", schema: [], messages: { nested: "Declare components at module scope." } },
  create(context) {
    const check = (node) => {
      if (isComponent(context, node) && enclosingComponent(context, node)) {
        context.report({ node, messageId: "nested" })
      }
    }
    return { FunctionDeclaration: check, VariableDeclarator: check }
  },
}
export default noNestedComponents
