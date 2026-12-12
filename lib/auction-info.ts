export const TO_CONFIRM = 'TO BE CONFIRMED BY CHRONO LUXE'

export type InfoItem = { title: string; text: string; pending?: boolean }

/** Pending items show the TO_CONFIRM marker instead of a figure. Replace `text` and set `pending: false` once confirmed. */
export const howAuctionsWork: InfoItem[] = [
  { title: 'Registration', text: 'Choose an auction date and register your interest through the contact form. We reply in writing with the terms for that date.' },
  { title: 'Verification', text: 'Identity and eligibility checks required before taking part.', pending: true },
  { title: 'Deposit', text: 'Whether a deposit applies, its amount, and when it is refunded.', pending: true },
  { title: 'How bidding works', text: 'This website does not take bids. The bidding method for each event is confirmed in writing before it starts.', pending: true },
  { title: "Buyer's premium and VAT", text: "Buyer's premium rate, and whether VAT applies to the hammer price and the premium.", pending: true },
  { title: 'Payment deadline', text: 'How long a successful buyer has to pay, and the accepted payment methods.', pending: true },
  { title: 'Collection and delivery', text: 'Collection in Dubai and delivery within Dubai, with any costs.', pending: true },
  { title: 'Extension rules', text: 'Whether closing times extend when a late bid arrives, and by how long.', pending: true },
  { title: 'If the buyer does not pay', text: 'What happens to the lot, any deposit, and the buyer\u2019s future participation.', pending: true },
]

export const auctionFaq: InfoItem[] = [
  { title: 'When are the auctions?', text: 'Every Monday and Thursday, 8:00 PM to 10:00 PM Dubai time (Asia/Dubai). The next dates are listed on the auctions page. Registration is by enquiry.' },
  { title: 'What time do they start?', text: 'The start time is confirmed in writing when you register.' },
  { title: 'Can I bid on this website?', text: 'No. This website shows the schedule and lots and takes registrations of interest only. It does not take bids or payments for auctions.' },
  { title: 'How do I register?', text: 'Select "Register interest" next to a date. The contact form opens with that date filled in.' },
  { title: 'Is there a deposit?', text: 'Whether a deposit applies, and its amount.', pending: true },
  { title: 'Are there fees on top of the hammer price?', text: "Buyer's premium and VAT.", pending: true },
  { title: 'Do closing times extend?', text: 'Extension rules for late bids.', pending: true },
  { title: 'Who runs the auctions?', text: 'Chrono Lux for Auctions Organizing, Al Mateena, Dubai, UAE.' },
]
