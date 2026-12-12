export type InfoItem = { title: string; text: string }

export const FEES_PAYMENT_DEPOSITS =
  "Fees, payment and deposits: the buyer's premium (if any), any deposit, the payment deadline and the accepted payment methods are published in writing for each auction before it starts. No fee is charged for registering interest or for placing a bid."

export const howAuctionsWork: InfoItem[] = [
  { title: 'Registration', text: 'Choose an auction date and register your interest through the contact form. We reply in writing with the terms for that date.' },
  { title: 'How bidding works', text: 'This website does not take bids. The bidding method for each event is confirmed in writing before it starts.' },
  { title: 'Fees, payment and deposits', text: FEES_PAYMENT_DEPOSITS },
  { title: 'Collection and delivery', text: 'Delivery within Dubai only. Delivery time, cost and handover are confirmed in writing before each auction.' },
  {
    title: 'If the buyer does not pay',
    text: 'The winning bidder must pay the final price within the payment deadline stated in writing for that event. If payment is not completed in time, we may cancel the sale, keep any deposit required for that event, and refuse registration for future auctions.',
  },
]

export const auctionFaq: InfoItem[] = [
  { title: 'When are the auctions?', text: 'Every Monday and Thursday, 8:00 PM to 10:00 PM Dubai time (Asia/Dubai). The next dates are listed on the auctions page. Registration is by enquiry.' },
  { title: 'What time do they start?', text: 'The start time is confirmed in writing when you register.' },
  { title: 'Can I bid on this website?', text: 'No. This website shows the schedule and lots and takes registrations of interest only. It does not take bids or payments for auctions.' },
  { title: 'How do I register?', text: 'Select "Register interest" next to a date. The contact form opens with that date filled in.' },
  { title: 'Are there fees, deposits or a payment deadline?', text: FEES_PAYMENT_DEPOSITS },
  { title: 'Who runs the auctions?', text: 'Chrono Lux for Auctions Organizing, Al Mateena, Dubai, UAE.' },
]
