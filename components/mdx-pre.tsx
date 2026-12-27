import {
  type ComponentProps,
  type CSSProperties,
  Fragment,
  isValidElement,
} from "react"

import {
  type BundledLanguage,
  bundledLanguages,
  codeToTokens,
} from "shiki/bundle/web"

interface MdxPreProps extends ComponentProps<"pre"> {}

export async function MdxPre({
  children,
  ...props
}: MdxPreProps) {
  if (!isValidElement<ComponentProps<"code">>(children) || children.type !== "code") {
    return (
      <pre {...props}>{children}</pre>
    )
  }

  const {
    children: source,
    className,
    ...codeProps
  } = children.props
  const language = className?.match(/(?:^|\s)language-([^\s]+)/)?.[1]?.toLowerCase()

  if (
    typeof source !== "string" ||
    !language ||
    !Object.hasOwn(bundledLanguages, language)
  ) {
    return (
      <pre {...props}>{children}</pre>
    )
  }

  const {
    tokens,
  } = await codeToTokens(source, {
    lang: language as BundledLanguage,
    themes: {
      light: "github-light",
      dark: "nord",
    },
    defaultColor: false,
    colorReplacements: {
      "github-light": {
        "#24292e": "var(--foreground)",
        "#6f42c1": "var(--code-brand-accent)",
        "#d73a49": "#b51c48",
        "#e36209": "#7135ad",
        "#22863a": "#39721e",
        "#032f62": "#954600",
        "#005cc5": "#095bbb",
        "#6a737d": "var(--muted-foreground)",
        "#586069": "var(--muted-foreground)",
        "#b31d28": "var(--destructive)",
        "#fafbfc": "var(--foreground)",
        "#f6f8fa": "var(--muted-foreground)",
      },
      nord: {
        "#d8dee9": "#ded5c5",
        "#d8dee9ff": "#ded5c5",
        "#eceff4": "#ded5c5",
        "#616e88": "#a09788",
        "#81a1c1": "#d8a18b",
        "#a3be8c": "#b7c49b",
        "#88c0d0": "#e2bf86",
        "#ebcb8b": "#e2bf86",
        "#b48ead": "#c4add0",
        "#8fbcbb": "#9ebebd",
        "#5e81ac": "#9ebebd",
        "#bf616a": "#e09380",
        "#d08770": "#d8a18b",
      },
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
