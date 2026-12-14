import { type ComponentProps, type CSSProperties, Fragment, isValidElement } from "react"

import { type BundledLanguage, bundledLanguages, codeToTokens } from "shiki/bundle/web"

interface MdxPreProps extends ComponentProps<"pre"> {}

export async function MdxPre({ children, ...props }: MdxPreProps) {
  if (!isValidElement<ComponentProps<"code">>(children) || children.type !== "code") {
    return (
      <pre {...props}>{children}</pre>
    )
  }

  const { children: source, className, ...codeProps } = children.props
  const language = className?.match(/(?:^|\s)language-([^\s]+)/)?.[1]?.toLowerCase()
  if (typeof source !== "string" || !language || !Object.hasOwn(bundledLanguages, language)) {
    return (
      <pre {...props}>{children}</pre>
    )
  }

  const { tokens } = await codeToTokens(source, {
    lang: language as BundledLanguage,
    themes: { light: "github-light", dark: "vesper" },
    defaultColor: false,
    colorReplacements: {
      "github-light": {
        "#6f42c1": "var(--code-brand-accent)",
        "#d73a49": "#8b1420",
        "#e36209": "#733500",
        "#22863a": "#165525",
        "#005cc5": "#004187",
        "#6a737d": "#50565e",
      },
      vesper: { "#ffc799": "var(--code-brand-accent)", "#8b8b8b94": "#a0a0a0" },
    },
  })

  return (
    <pre {...props}>
      <code {...codeProps} className={className}>
        {tokens.map((line, lineIndex) => (
          <Fragment key={lineIndex}>
            {lineIndex > 0 && "\n"}
            {line.map((token, tokenIndex) => (
              <span key={tokenIndex} className="syntax-token" style={token.htmlStyle as CSSProperties}>
                {token.content}
              </span>
            ))}
          </Fragment>
        ))}
      </code>
    </pre>
  )
}
