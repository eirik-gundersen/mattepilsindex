import { assemble, AssemblyError, simulate, type RunResult } from './index'

export type RunnerMessage =
  | { kind: 'result'; result: Omit<RunResult, 'error'>; error: { message: string; line: number | null } | null }
  | { kind: 'error'; message: string; line: number | null }

self.onmessage = ({ data }: MessageEvent<string>) => {
  let response: RunnerMessage
  try {
    const { error, ...result } = simulate(assemble(data))
    response = { kind: 'result', result, error: error ? { message: error.message, line: error.line } : null }
  } catch (error) {
    response = error instanceof AssemblyError
      ? { kind: 'error', message: error.message, line: error.line }
      : { kind: 'error', message: 'Kunne ikke kjøre programmet.', line: null }
  }
  self.postMessage(response)
}
