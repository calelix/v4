import { printers as estreePrinters } from "prettier/plugins/estree"

import { applyCurly } from "./curly.mjs"
import { applyJsxReturnParens } from "./jsx-return-parens.mjs"

const estree = estreePrinters.estree

export const printers = {
  estree: {
    ...estree,
    print(path, options, print, args) {
      applyCurly(path.node, options)
      const printed = estree.print(path, options, print, args)
      return applyJsxReturnParens(path, printed)
    },
  },
}
