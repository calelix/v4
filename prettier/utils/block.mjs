export function createBlock(statements, { locStart, locEnd }) {
  const start = locStart(statements[0])
  const end = locEnd(statements[statements.length - 1])
  return { type: "BlockStatement", body: statements, start, end, range: [start, end] }
}
