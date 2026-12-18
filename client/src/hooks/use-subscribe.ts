// Newsletter sign-up: POST /api/v1/subscribers (docs/api.md#public-routes).
import { useMutation } from '@tanstack/react-query';
import type { UseMutationResult } from '@tanstack/react-query';

import type { SubscribeInput, SubscribeResult } from '@my-portfolio/shared';

import { ApiError, apiPost } from '@/lib/api';

const RATE_LIMITED_MESSAGE = 'Too many sign-up attempts. Please wait a few minutes and try again.';
const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

/** A message safe and readable enough for NewsletterForm's error line. */
export function subscribeErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 429) return RATE_LIMITED_MESSAGE;
    // 4xx messages are safe by design (docs/errors-and-validation.md); 5xx and network are generic.
    if (error.status >= 400 && error.status < 500 && error.message) return error.message;
  }
  return GENERIC_MESSAGE;
}

/** The mutation rejects with an Error whose message is ready to show. */
export function useSubscribe(): UseMutationResult<SubscribeResult, Error, SubscribeInput> {
  return useMutation<SubscribeResult, Error, SubscribeInput>({
    mutationFn: async (input) => {
      try {
        return await apiPost<SubscribeResult>('/subscribers', input);
      } catch (error) {
        throw new Error(subscribeErrorMessage(error), { cause: error });
      }
    },
  });
}
