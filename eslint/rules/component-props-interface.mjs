import { componentVisitors, propsInterface } from "../utils/component.mjs"

const componentPropsInterface = {
  meta: { type: "suggestion", schema: [], messages: { interface: "Declare component props with an interface." } },
  create(context) {
    return componentVisitors(context, (node, fn) => {
      if (fn.params[0] && !propsInterface(context, fn)) {
        context.report({ node, messageId: "interface" })
      }
    })
  },
}
export default componentPropsInterface
