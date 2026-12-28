import {
  Button,
} from "@/components/ui/button"
import {
  Spinner,
} from "@/components/ui/spinner"

import type {
  RequestState,
} from "./photos"

interface RequestStatusProps {
  status?: RequestState
  errorMessage: string
  onRetry: () => void
}

export function RequestStatus({
  status,
  errorMessage,
  onRetry,
}: RequestStatusProps) {
  const isLoading = status === "loading"
  const isError = status === "error"

  return (
    <>
      <span role="status" className="sr-only">
        {isLoading ? "불러오는 중" : ""}
      </span>
      {isLoading && <Spinner aria-hidden="true" className="motion-reduce:animate-none" />}
      {isError && <RequestError errorMessage={errorMessage} onRetry={onRetry} />}
    </>
  )
}

interface RequestErrorProps {
  errorMessage: string
  onRetry: () => void
  disabled?: boolean
}

export function RequestError({
  errorMessage,
  onRetry,
  disabled,
}: RequestErrorProps) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3">
      <p role="status">{errorMessage}</p>
      <Button
        variant="link"
        onClick={onRetry}
        disabled={disabled}
        type="button"
        className="min-h-11 px-0 text-sm underline"
      >
        다시 시도
      </Button>
    </div>
  )
}
