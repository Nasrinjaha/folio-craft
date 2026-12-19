// Response of POST /api/v1/subscribers. Always the same, so it reveals nothing about the list.
export interface SubscribeResult {
  subscribed: true;
}

export type SubscriberSource = 'BLOG' | 'POST' | 'ABOUT';

/** A subscriber as the admin sees it (docs/api.md#subscribers). Never includes ownerId. */
export interface AdminSubscriber {
  id: number;
  email: string;
  source: SubscriberSource;
  /** ISO 8601 date-time. */
  subscribedAt: string;
  isActive: boolean;
}

/** Counts over the whole list, whatever the filters. */
export interface SubscriberCounts {
  all: number;
  active: number;
}
