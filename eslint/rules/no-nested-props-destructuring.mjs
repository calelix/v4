import { componentVisitors } from "../utils/component.mjs"

const noNestedPropsDestructuring = {
  meta: { type: "suggestion", schema: [], messages: { nested: "Destructure component props only one level deep." } },
  create(context) {
    return componentVisitors(context, (_node, fn) => {
      const props = fn.params[0]
      if (
        props?.type === "ObjectPattern" &&
        props.properties.some(
          (property) =>
            property.type === "Property" &&
            property.value.type !== "Identifier" &&
            !(property.value.type === "AssignmentPattern" && property.value.left.type === "Identifier")
        )
      ) {
        context.report({ node: props, messageId: "nested" })
      }
    })
  },
}
export default noNestedPropsDestructuring
