import { componentVisitors, propsInterface } from "../utils/component.mjs"

const componentPropsPlacement = {
  meta: {
    type: "suggestion",
    schema: [],
    messages: { placement: "Declare the component props interface immediately above the component." },
  },
  create(context) {
    return componentVisitors(context, (node, fn, statement) => {
      const props = propsInterface(context, fn)
      if (!props) {
        return
      }
      const statements = statement.parent.type === "Program" ? statement.parent.body : []
      const previous = statements[statements.indexOf(statement) - 1]
      const preceding = previous?.type === "ExportNamedDeclaration" ? previous.declaration : previous
      if (preceding !== props) {
        context.report({ node, messageId: "placement" })
      }
    })
  },
}
export default componentPropsPlacement
