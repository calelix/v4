import componentFunctionDeclaration from "./rules/component-function-declaration.mjs"
import componentLocalArrowFunction from "./rules/component-local-arrow-function.mjs"
import componentPropsInterface from "./rules/component-props-interface.mjs"
import componentPropsPlacement from "./rules/component-props-placement.mjs"
import jsxReturnParens from "./rules/jsx-return-parens.mjs"
import noInlineEventHandlers from "./rules/no-inline-event-handlers.mjs"
import noNestedComponents from "./rules/no-nested-components.mjs"
import noNestedPropsDestructuring from "./rules/no-nested-props-destructuring.mjs"
import reactImportFirst from "./rules/react-import-first.mjs"
import reactImportGroupSpacing from "./rules/react-import-group-spacing.mjs"
import switchCaseBraces from "./rules/switch-case-braces.mjs"
import typeImportFirst from "./rules/type-import-first.mjs"

const local = {
  rules: {
    "component-function-declaration": componentFunctionDeclaration,
    "component-local-arrow-function": componentLocalArrowFunction,
    "component-props-interface": componentPropsInterface,
    "component-props-placement": componentPropsPlacement,
    "jsx-return-parens": jsxReturnParens,
    "no-inline-event-handlers": noInlineEventHandlers,
    "no-nested-components": noNestedComponents,
    "no-nested-props-destructuring": noNestedPropsDestructuring,
    "react-import-first": reactImportFirst,
    "react-import-group-spacing": reactImportGroupSpacing,
    "switch-case-braces": switchCaseBraces,
    "type-import-first": typeImportFirst,
  },
}

export default local
