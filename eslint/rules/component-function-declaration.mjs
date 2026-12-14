import { isComponent } from "../utils/component.mjs"

const componentFunctionDeclaration = {
  meta: {
    type: "suggestion",
    schema: [],
    messages: { declaration: "Declare components with a function declaration." },
  },
  create(context) {
    return {
      VariableDeclarator(node) {
        if (isComponent(context, node)) {
          context.report({ node, messageId: "declaration" })
        }
      },
    }
  },
}
export default componentFunctionDeclaration
