-- Better Auth tables for bidder accounts (camelCase columns are Better Auth defaults).
CREATE TABLE IF NOT EXISTS "user" (
  "id" text PRIMARY KEY,
  "name" text NOT NULL,
  "email" text NOT NULL UNIQUE,
  "emailVerified" boolean NOT NULL DEFAULT false,
  "image" text,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "session" (
  "id" text PRIMARY KEY,
  "expiresAt" timestamp NOT NULL,
  "token" text NOT NULL UNIQUE,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "account" (
  "id" text PRIMARY KEY,
  "accountId" text NOT NULL,
  "providerId" text NOT NULL,
  "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamp,
  "refreshTokenExpiresAt" timestamp,
  "scope" text,
  "password" text,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "verification" (
  "id" text PRIMARY KEY,
  "identifier" text NOT NULL,
  "value" text NOT NULL,
  "expiresAt" timestamp NOT NULL,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS session_user_id_idx ON "session" ("userId");
CREATE INDEX IF NOT EXISTS account_user_id_idx ON "account" ("userId");

-- Auctions. All money columns are whole AED except *_fils, which are Stripe minor units.
CREATE TABLE IF NOT EXISTS auctions (
  id serial PRIMARY KEY,
  listing_slug text NOT NULL,
  title text NOT NULL,
  opening_aed integer NOT NULL CHECK (opening_aed > 0),
  reserve_aed integer CHECK (reserve_aed IS NULL OR reserve_aed > 0),
  deposit_fils integer NOT NULL CHECK (deposit_fils > 0),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  hard_end_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'open',
  current_bid_aed integer,
  high_bidder_id text,
  bid_count integer NOT NULL DEFAULT 0,
  winner_id text,
  winning_bid_aed integer,
  deposit_captured_fils integer NOT NULL DEFAULT 0,
  payment_due_at timestamptz,
  balance_session_id text,
  balance_attempt integer NOT NULL DEFAULT 0,
  winner_notified_at timestamptz,
  closed_at timestamptz,
  paid_at timestamptz,
  livemode boolean NOT NULL,
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at AND hard_end_at >= ends_at AND hard_end_at <= starts_at + interval '7 days')
);

CREATE UNIQUE INDEX IF NOT EXISTS auctions_one_active_per_listing
  ON auctions (listing_slug) WHERE status IN ('open', 'awaiting_payment', 'paid');
CREATE INDEX IF NOT EXISTS auctions_status_ends_at ON auctions (status, ends_at);

CREATE TABLE IF NOT EXISTS auction_registrations (
  id serial PRIMARY KEY,
  auction_id integer NOT NULL REFERENCES auctions(id),
  user_id text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  deposit_fils integer NOT NULL,
  payment_intent_id text UNIQUE,
  terms_accepted_at timestamptz NOT NULL,
  held_at timestamptz,
  settled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS auction_registrations_one_active
  ON auction_registrations (auction_id, user_id) WHERE status IN ('pending', 'held', 'captured');
CREATE INDEX IF NOT EXISTS auction_registrations_auction_status ON auction_registrations (auction_id, status);

CREATE TABLE IF NOT EXISTS auction_bids (
  id serial PRIMARY KEY,
  auction_id integer NOT NULL REFERENCES auctions(id),
  user_id text NOT NULL,
  registration_id integer NOT NULL REFERENCES auction_registrations(id),
  amount_aed integer NOT NULL CHECK (amount_aed > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS auction_bids_auction_amount ON auction_bids (auction_id, amount_aed DESC, id);
