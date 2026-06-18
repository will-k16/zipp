# CLAUDE.md — Zipp App Specification

## Overview

Zipp is a Reddit-style community social platform for students. Users post content to a shared feed and to temporary community boards called **Temp Boards**. A reputation system called **Cred** governs posting privileges, board creation, and social standing. The app is primarily desktop-first.

---

## Tech Stack

- **Frontend:** Next.js (App Router) + Tailwind CSS
- **Backend/DB:** Supabase (PostgreSQL + Auth + Storage)
- **Auth:** Supabase Auth (email + password)
- **Image storage:** Supabase Storage buckets
- **Admin panel:** Custom `/admin` route (protected, role-gated)

---

## Database Schema

### `users` (extends Supabase auth.users)
| Column | Type | Notes |
|---|---|---|
| `id` | uuid | FK to auth.users |
| `username` | text | Unique, required |
| `bio` | text | Optional, max 160 chars |
| `avatar_url` | text | Supabase Storage URL |
| `cred` | integer | Default: 10, min: 0 |
| `role` | text | `'user'` or `'admin'` |
| `created_at` | timestamp | |
| `shop_items` | jsonb | Array of owned cosmetic item IDs |

### `posts`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `user_id` | uuid | FK to users |
| `board_id` | uuid | FK to temp_boards, nullable (null = general feed) |
| `title` | text | Optional, max 150 chars |
| `body` | text | Optional, required if no image |
| `image_url` | text | Optional Supabase Storage URL, required if no body |
| `is_anonymous` | boolean | Default false |
| `tags` | text[] | Array of tag strings |
| `cred_staked` | integer | Min 1, max user's total cred at time of post |
| `cred_settled` | boolean | Default false (becomes true after scoring window closes) |
| `score` | integer | Computed: (sparks - douses), updated live |
| `created_at` | timestamp | |

### `votes`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `post_id` | uuid | FK to posts |
| `user_id` | uuid | FK to users |
| `vote_type` | text | `'spark'` or `'douse'` |
| `created_at` | timestamp | |
| Unique constraint on `(post_id, user_id)` | | One vote per user per post |

### `tags`
| Column | Type | Notes |
|---|---|---|
| `tag` | text | PK |
| `post_count` | integer | Incremented on each post using this tag |

### `temp_boards`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `creator_id` | uuid | FK to users |
| `title` | text | Required, max 80 chars |
| `description` | text | Optional, max 300 chars |
| `end_date` | timestamp | Required |
| `culmination_type` | text | See Culmination Types below |
| `culmination_options` | jsonb | For types that need custom choices |
| `culmination_result` | jsonb | Populated after end_date passes |
| `is_active` | boolean | False after end_date (cron sets this) |
| `cred_cost_paid` | integer | Always 10 |
| `created_at` | timestamp | |

### `board_votes`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `board_id` | uuid | FK to temp_boards |
| `user_id` | uuid | FK to users |
| `choice` | text | The user's culmination vote |
| `created_at` | timestamp | |
| Unique constraint on `(board_id, user_id)` | | One vote per user per board |

### `daily_interaction_log`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `user_id` | uuid | FK to users |
| `post_id` | uuid | FK to posts |
| `date` | date | Date of interaction (UTC) |
| Unique constraint on `(user_id, post_id)` | | Prevents re-interacting with same post |

### `daily_cred_grants`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `user_id` | uuid | FK to users |
| `date` | date | UTC date of grant |
| Unique constraint on `(user_id, date)` | | Max one grant per user per day |

### `vouch_log`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `from_user_id` | uuid | FK to users |
| `to_user_id` | uuid | FK to users |
| `amount` | integer | Amount gifted (1–5) |
| `created_at` | timestamp | |

### `shop_purchases`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `user_id` | uuid | FK to users |
| `item_id` | text | Shop item identifier |
| `cred_spent` | integer | Cred deducted at time of purchase |
| `created_at` | timestamp | |

---

## Reputation System — Cred

**Cred** is the app's reputation currency. Think of it like a credit score: high Cred = trusted, visible, and able to participate in high-stakes decisions. Low Cred = limited posting power.

### Starting Cred
- Every new account starts with **10 Cred**.

### Earning Cred

#### Daily interaction grant
- A user interacts with **5 unique posts** they have never interacted with before (spark or douse).
- Each post must be distinct and previously uninteracted with by that user (enforced via `daily_interaction_log`).
- This grants **+1 Cred**, max **once per calendar day** (UTC), enforced via `daily_cred_grants`.
- A background job (or Supabase function) checks at midnight UTC if the user hit 5 unique new interactions that day.

#### Post performance (Cred settlement)
- Every post has a **24-hour scoring window** starting from creation.
- At window close, the post's **net score** = sparks − douses is evaluated relative to `cred_staked`:

| Net score | Cred outcome |
|---|---|
| +10 or higher | +`cred_staked` × 1.5 (rounded down) |
| +3 to +9 | +`cred_staked` |
| 0 to +2 | No change |
| −1 to −4 | −`cred_staked` × 0.5 (rounded up) |
| −5 or lower | −`cred_staked` |

- `cred_settled` is set to `true` after this calculation runs.
- Cred can never drop below 0.

#### Vouching
- Any user can gift Cred to another user using the **Vouch** feature on their profile.
- Lifetime vouch cap: a user can only send a total of **5 Cred to any single person**, ever.
- The vouch log enforces this: sum of `amount` where `(from_user_id, to_user_id)` must never exceed 5.
- Minimum vouch: 1 Cred. Maximum single vouch: 5 Cred (subject to lifetime cap).
- Vouching deducts from the sender's Cred.

### Spending Cred
- Creating a Temp Board costs **10 Cred** (deducted immediately on creation).
- Staking on posts (see Posts section).
- Shop purchases (see Shop section).

### Cred Gates
| Action | Minimum Cred required |
|---|---|
| Post anything | 1 (must have at least 1 to stake) |
| Create a Temp Board | 10 (plus the 10 cost) |
| Vouch for someone | 1 |
| Buy from shop | Varies |

---

## Posts

### Content Rules
- A post **must** have at least one of: text body or image. Both are allowed. Title alone is not sufficient.
- Title: optional, max 150 characters.
- Body: optional text, max 5,000 characters (markdown supported).
- Image: optional, single image upload, stored in Supabase Storage, max 10MB, formats: JPG, PNG, GIF, WEBP.
- Tags: optional, 1–5 tags per post. Selected from suggested tags or typed manually (max 30 chars each, lowercase, no spaces — hyphens allowed).

### Staking
- When submitting a post, the user selects how much Cred to stake: **minimum 1, maximum their total current Cred**.
- Staked Cred is held (effectively "locked") until the 24-hour settlement window closes.
- If a user tries to post with 0 Cred, they are blocked with the message: *"You need at least 1 Cred to post. Interact with posts daily to earn Cred."*

### Voting — Sparks and Douses
- **Spark** = upvote. **Douse** = downvote.
- Each user can Spark or Douse a post once. They can switch between Spark and Douse (toggle), but cannot vote for both simultaneously.
- Voting on a post counts as an "interaction" for the daily Cred grant (only on first-ever interaction with that post per user).
- A user cannot Spark or Douse their own post.

### Anonymity
- When creating a post, users can toggle **Shroud** mode (anonymous posting).
- Shrouded posts display a generic avatar and the name *"Unknown"* instead of the user's profile.
- Shrouded posts are **not** automatically revealed at any threshold (unlike the cold start idea — anonymity is permanent unless the author changes it).
- The original poster can **toggle anonymity on or off** at any time after posting via a post settings menu.
- The original poster **cannot delete** their posts.
- Admins can delete any post from the admin panel.

### Tags & Suggestions
- Tags are stored in the `tags` table with a running `post_count`.
- When a user is typing a tag while creating a post, the top 10 tags by `post_count` matching their input are suggested in a dropdown.
- A tag is created in the `tags` table on first use; `post_count` increments on each subsequent use.
- Tags are displayed on posts as clickable pills that filter the feed.

### Feed Sorting
The general feed (not a Temp Board) can be sorted by:
- **Hot** (default): score / (hours since post + 2)^1.5 — standard decay formula
- **New**: reverse chronological
- **Top**: highest net score of all time
- **Rising**: posts under 6 hours old with score ≥ 5

---

## Temp Boards

### Overview
Temp Boards are time-limited community spaces tied to a specific topic or decision. They appear on a dedicated **Boards** page, sorted by end date ascending (soonest closing = top).

### Creation
- Any user with ≥ 10 Cred can create a Temp Board.
- Cost: **10 Cred**, deducted on creation.
- Required fields: title, end date (must be at least 1 hour from now, max 30 days).
- Optional: description, culmination type + options.

### Culmination Types
When creating a Temp Board, the creator selects one culmination type. At end date, the board closes and the result is computed and displayed permanently on the board's page.

| Type | Description | Result computed as |
|---|---|---|
| `yes_no` | Community votes Yes or No on a decision | Majority of board votes |
| `poll` | Creator provides 2–6 custom options; community picks one | Option with most votes |
| `ranked` | Creator provides 3–8 options; users rank them 1st–last | Instant-runoff voting result |
| `theme` | Creator provides a theme prompt (e.g. "What's the party theme?"); users pick from 2–6 options | Most-voted option |
| `sentiment` | Community rates the topic on a 1–5 scale | Average rating, shown as X.X / 5 |
| `open_call` | Users submit short text responses (max 100 chars) to an open prompt; no structured result | Top 3 most-sparked responses shown |
| `prediction` | Creator states a claim (e.g. "We'll win Friday's game"); users vote Agree / Disagree | Result shown as percentage split |
| `bracket` | Creator provides 4 or 8 options in a bracket format; community votes on each matchup as they're posted | Final bracket winner |

### Board Voting
- Any registered user can vote on a board's culmination (does not require Cred).
- Users can only vote once per board.
- Voting is separate from posting — users can vote on the culmination without posting to the board.
- Board votes do **not** count toward the daily interaction Cred grant.

### Board Feed
- Each Temp Board has its own post feed (same post rules as general feed).
- Posts made within a board are visible on the board page and optionally on the general feed (creator chooses at board creation: "Posts here also appear in main feed: yes/no").
- Board posts still require Cred staking.

### Expiry
- At end date, a Supabase scheduled function (pg_cron) marks `is_active = false` and computes `culmination_result`.
- Posts inside the board remain viewable after closing but no new posts or votes are accepted.
- Closed boards are moved to an "Archived" section at the bottom of the Boards page.

---

## Shop

Users spend Cred in the shop to purchase cosmetic items for their profile. No gameplay advantage is sold — shop items are purely aesthetic.

| Item | Description | Cred cost |
|---|---|---|
| Profile border — Bronze | Adds a bronze animated border to your profile avatar | 5 |
| Profile border — Silver | Adds a silver animated border | 15 |
| Profile border — Gold | Adds a gold animated border | 30 |
| Username color — Blue | Your username displays in blue across the app | 10 |
| Username color — Red | Your username displays in red | 10 |
| Username color — Purple | Your username displays in purple | 10 |
| Username color — Green | Your username displays in green | 10 |
| Spark multiplier badge | A small badge on your profile showing your lifetime Sparks received | 20 |
| Shroud skin | Replaces the default "Unknown" anonymous avatar with a custom mystery avatar | 8 |
| Extended bio | Increases bio character limit from 160 to 400 chars | 25 |
| Custom post flair | Lets you add a small colored label to your posts (you pick the text, max 12 chars) | 35 |

- Items are permanent once purchased (no expiry).
- Each item can only be purchased once per account (except username colors — buying a new color replaces the previous one but does not refund it).
- Purchased items are stored in `users.shop_items` (jsonb array of item IDs) and `shop_purchases` (audit log).

---

## Authentication & Accounts

- Auth is handled entirely by **Supabase Auth** (email + password).
- On signup: user provides email, password, and a unique username. A profile row is created in `users` with 10 starting Cred.
- Email verification is required before posting.
- Password reset via email (Supabase default flow).
- Session is JWT-based, managed by Supabase client.
- No third-party OAuth in v1.

---

## Pages & Navigation

| Route | Description |
|---|---|
| `/` | General feed (sorted Hot by default) |
| `/boards` | Temp Boards list (sorted by end date ascending) |
| `/boards/[id]` | Individual Temp Board page |
| `/post/[id]` | Individual post + comments thread |
| `/profile/[username]` | Public user profile |
| `/profile/me` | Own profile (editable) |
| `/shop` | Cred shop |
| `/admin` | Admin panel (role-gated) |
| `/auth/login` | Login |
| `/auth/signup` | Signup |

---

## Admin Panel (`/admin`)

The admin panel is accessible only to users with `role = 'admin'` in the `users` table. It is a protected Next.js route that checks the user's role server-side.

### Features

#### Post management
- Table view of all posts, sortable by: date, score, cred_staked, board, user.
- Filters: anonymous only, by tag, by board, by date range.
- Per-post actions:
  - **View** — see full post content inline.
  - **Delete** — permanently removes post and its votes. Cred staked is refunded to the author. A deletion note is stored (not visible to the author).
  - **Edit body/title** — admin can edit post text. An "edited by admin" flag is shown on the post.
  - **Force reveal** — removes anonymity from a Shrouded post (for moderation purposes). Logged in an audit table.
  - **Tag edit** — add or remove tags from any post.

#### User management
- Table view of all users, sortable by: Cred, join date, post count.
- Per-user actions:
  - **View profile** — see all posts, votes, boards created.
  - **Adjust Cred** — manually add or deduct Cred (requires a reason string, logged).
  - **Suspend account** — blocks login and posting. Reversible.
  - **Delete account** — soft-delete (anonymizes all posts, removes profile).
  - **Promote to admin** — grants `role = 'admin'`.

#### Temp Board management
- Table view of all boards: active, archived.
- Per-board actions:
  - **View** — see board details and all posts within.
  - **Close early** — marks `is_active = false` before end_date and triggers culmination computation.
  - **Delete** — removes board and all its posts. Cred refunded to creator.
  - **Edit** — change title, description, or end_date (cannot change culmination type after creation).

#### Tag management
- Table of all tags sorted by `post_count`.
- Admin can rename or delete a tag (deletion removes it from all posts using it).

#### Audit log
- Timestamped log of all admin actions: who did what, to which record, and any attached reason.

---

## Key Business Logic — Edge Cases & Rules

- A user who reaches **0 Cred** cannot post. They must earn Cred through daily interactions.
- If a user's Cred drops below 10 after creating a Temp Board, they keep the board but cannot create another until they recover to 10+.
- Staked Cred is not deducted from the user's balance until settlement — it is "reserved." The user's effective available Cred for staking on new posts during the 24-hour window is `total_cred − sum of unsettled stakes`.
- A user cannot vouch for themselves.
- A user cannot vouch more than 5 total Cred to the same recipient across all time.
- Voting on your own post is blocked at the database level (RLS policy) and the UI level.
- Posts inside closed Temp Boards still settle Cred if their 24-hour window hasn't passed yet.

---

## Naming Conventions Summary

| Concept | Name in App |
|---|---|
| Upvote | Spark |
| Downvote | Douse |
| Reputation | Cred |
| Anonymous post | Shrouded post |
| Temporary community board | Temp Board |
| Shop | The Exchange |

---

*This spec is the source of truth for the Zipp v1 build. All implementation decisions not covered here should default to the simplest option and be documented as a follow-up.*