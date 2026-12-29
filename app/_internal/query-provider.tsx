"use client"

import type {
  ReactNode,
} from "react"

import {
  environmentManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query"

let browserQueryClient: QueryClient | undefined

interface QueryProviderProps {
  children: ReactNode
}

export function QueryProvider({
  children,
}: QueryProviderProps) {
  const queryClient = getQueryClient()

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

function makeQueryClient() {
  return new QueryClient()
}

function getQueryClient() {
  if (environmentManager.isServer()) {
    return makeQueryClient()
  }

  if (!browserQueryClient) {
    browserQueryClient = makeQueryClient()
  }

  return browserQueryClient
}
