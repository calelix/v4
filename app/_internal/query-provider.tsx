"use client"

import type {
  ReactNode,
} from "react"

import {
  environmentManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query"

let browserClient: QueryClient | undefined

interface QueryProviderProps {
  children: ReactNode
}

export function QueryProvider({
  children,
}: QueryProviderProps) {
  return (
    <QueryClientProvider client={getQueryClient()}>{children}</QueryClientProvider>
  )
}

function getQueryClient() {
  if (environmentManager.isServer()) {
    return new QueryClient()
  }

  browserClient ??= new QueryClient()

  return browserClient
}
