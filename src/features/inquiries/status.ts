/** Customer-facing words for every status. Plain data: server and client. */

export type InquiryStatus = "received" | "in_review" | "awaiting_customer" | "responded" | "accepted" | "declined" | "closed" | "archived";

export const statusText: Record<InquiryStatus, { label: string; text: string }> = {
  received: { label: "Received", text: "Your request is saved. I read every one myself." },
  in_review: { label: "Being reviewed", text: "I’m reading your request and preparing a reply." },
  awaiting_customer: { label: "Waiting for you", text: "I’ve asked a question or need something from you." },
  responded: { label: "Replied", text: "I’ve replied by email." },
  accepted: { label: "Going ahead", text: "We’ve agreed to go ahead. Next steps are by email." },
  declined: { label: "Not going ahead", text: "This request won’t go ahead. Thank you for sending it." },
  closed: { label: "Closed", text: "This request is closed." },
  archived: { label: "Closed", text: "This request is closed." },
};

export const inquiryStatuses = Object.keys(statusText) as InquiryStatus[];

export type BookingState =
  | "requested" | "reserved" | "confirmed" | "preview_in_progress" | "preview_ready" | "changes_requested" | "approved" | "declined"
  | "deposit_requested" | "deposit_verified" | "in_production" | "in_review" | "balance_due" | "completed" | "cancelled";

export const bookingStateText: Record<BookingState, { label: string; text: string; action: string | null }> = {
  requested: { label: "Brief received", text: "Your brief is saved. A production slot will be offered to you.", action: null },
  reserved: { label: "Slot held", text: "Your slot is held for you while I confirm it.", action: null },
  confirmed: { label: "Slot confirmed", text: "Your production slot is confirmed. The preview comes first.", action: null },
  preview_in_progress: { label: "Preview in progress", text: "I’m making a preview for you to judge before anything is paid.", action: null },
  preview_ready: { label: "Preview ready", text: "Your private preview is ready to watch.", action: "Watch the preview, then approve it, ask for changes or decline." },
  changes_requested: { label: "Changes requested", text: "Thanks for your notes. A revised preview is on its way.", action: null },
  approved: { label: "Preview approved", text: "You’ve approved the preview. A deposit request will follow.", action: null },
  declined: { label: "Declined", text: "You declined the preview. Nothing is owed.", action: null },
  deposit_requested: { label: "Deposit requested", text: "Production starts once the deposit is received and verified.", action: "Pay the deposit using the details sent to you by email, then quote your reference." },
  deposit_verified: { label: "Deposit verified", text: "Your deposit is verified. Production is about to begin.", action: null },
  in_production: { label: "In production", text: "The full film is being made.", action: null },
  in_review: { label: "Ready for your review", text: "The film is ready for your review, within the agreed rounds of changes.", action: "Review the film and reply by email with any changes." },
  balance_due: { label: "Balance due", text: "The film is finished. The final files are released once the balance is verified.", action: "Pay the remaining balance using the details sent to you by email." },
  completed: { label: "Delivered", text: "Your final files are ready to download.", action: null },
  cancelled: { label: "Cancelled", text: "This booking was cancelled.", action: null },
};

export const bookingStates = Object.keys(bookingStateText) as BookingState[];

/** What the admin may do next from each booking state (the database enforces the same map). */
export const nextStates: Record<BookingState, BookingState[]> = {
  requested: ["reserved", "confirmed", "cancelled"],
  reserved: ["requested", "confirmed", "cancelled"],
  confirmed: ["requested", "preview_in_progress", "cancelled"],
  preview_in_progress: ["preview_ready", "cancelled"],
  preview_ready: ["approved", "changes_requested", "declined", "preview_in_progress"],
  changes_requested: ["preview_in_progress", "cancelled"],
  approved: ["deposit_requested", "cancelled"],
  declined: [],
  deposit_requested: ["deposit_verified", "cancelled"],
  deposit_verified: ["in_production"],
  in_production: ["in_review"],
  in_review: ["in_production", "balance_due"],
  balance_due: ["completed"],
  completed: [],
  cancelled: [],
};
