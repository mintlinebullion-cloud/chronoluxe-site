import 'server-only'

// Every flag is OFF unless its environment variable is exactly "true".
function enabled(name: string) {
  return process.env[name] === 'true'
}

export const featureFlags = {
  bidding: enabled('BIDDING_ENABLED'),
  depositHolds: enabled('STRIPE_DEPOSIT_HOLDS_ENABLED'),
}
