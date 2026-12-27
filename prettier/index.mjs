import { printers as estreePrinters } from "prettier/plugins/estree"

import { applyCurly } from "./rules/curly.mjs"
import { applyJsxReturnParens } from "./rules/jsx-return-parens.mjs"
import { applyLogicalExpressionLinebreak } from "./rules/logical-expression-linebreak.mjs"
import { applyMultilineBraces } from "./rules/multiline-braces.mjs"
import { applySwitchCaseBraces } from "./rules/switch-case-braces.mjs"
import { applyTypeImportFirst } from "./rules/type-import-first.mjs"

const estree = estreePrinters.estree

export const printers = {
  estree: {
    ...estree,
    print(path, options, print, args) {
      applyCurly(path.node, options)
      applySwitchCaseBraces(path.node, options)
      applyTypeImportFirst(path.node, options)
      const printed = estree.print(path, options, print, args)
      const withMultilineBraces = applyMultilineBraces(path.node, options, printed)
      return applyLogicalExpressionLinebreak(path, options, applyJsxReturnParens(path, withMultilineBraces))
    },
  },
}
