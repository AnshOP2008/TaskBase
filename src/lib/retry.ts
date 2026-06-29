export const RETRY_DELAYS_MS = [30_000, 40_000, 60_000] as const;

export function sleep(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

type RetryOptions = {
  delaysMs?: readonly number[];
  onRetry?: (args: {
    operationName: string;
    attempt: number;
    delayMs: number;
    error: unknown;
  }) => void | Promise<void>;
};

export async function retryWithBackoff<T>(
  operationName: string,
  operation: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const delays = options.delaysMs ?? RETRY_DELAYS_MS;

  for (let attempt = 0; attempt <= delays.length; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      console.error(
        `[retry] ${operationName} failed (attempt ${attempt + 1}/${delays.length + 1})`,
        error,
      );

      if (attempt === delays.length) {
        throw error;
      }

      const delayMs = delays[attempt] ?? delays[delays.length - 1] ?? 0;
      await options.onRetry?.({
        operationName,
        attempt: attempt + 1,
        delayMs,
        error,
      });
      await sleep(delayMs);
    }
  }

  throw new Error(`${operationName} failed.`);
}
