import type {
  MDXComponents,
} from "mdx/types"

import {
  MdxPre,
} from "@/components/mdx-pre"

const components: MDXComponents = {
  pre: MdxPre,
  table: (props) => (
    <div className="typeset-scroll" role="region" aria-label="표 가로 스크롤" tabIndex={0}>
      <table {...props} />
    </div>
  ),
}

export function useMDXComponents(): MDXComponents {
  return components
}
