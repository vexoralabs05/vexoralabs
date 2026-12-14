# VEXORA Christmas Wish Tree

Public page: https://vexoralabs.com.lk/Christmas/

A standalone, responsive Christmas wish-tree experience in `Christmas/index.html`. It uses Three.js for the interactive 3D tree and Supabase JS v2 for persistence. It does not require a Node build or Netlify deployment.

## Features

- Create a personal tree with a name and private 4-digit owner PIN.
- Eight tree styles: Classic, Frost, Neon, Alpine, Candy, Rose, Aurora and Golden.
- Six toppers and six winter backgrounds.
- Share a unique tree URL using `?tree=<slug>`; native device sharing and clipboard fallback are supported.
- Twenty ornament choices, each carrying a wish message.
- Ornaments are shown in pages of twelve, so trees can keep growing.
- Wishes are sealed until the configured Christmas opening date.
- Senders receive a private wish receipt token and can read their own wish at any time.
- Senders can hide their names or allow visitors to read their wish after opening day.
- Tree owners can unlock their private owner view, update the tree design/name and pause or resume new wishes.
- Owner PIN-protected ornament deletion with a five-attempt, 15-minute lockout.
- Private wish reporting for spam, harassment, hate, personal information or other concerns.
- A leaderboard of trees with the most wishes.
- Realtime refresh through Supabase Broadcast.
- Responsive mobile layout and 3D ornament interaction.

## Supabase

Project: `Christmas` (`ttsjvefpektbpjhnpsfk`, region `eu-west-2`).

Base migrations:
- `vexora_christmas_tree_3d`
- `disable_public_christmas_preview_bypass`

Feature migrations:
- `decomytree_feature_expansion`
- `christmas_leaderboard`
- `fix_christmas_leaderboard_ranking`
- `revoke_legacy_public_wish_reader`
- `limit_christmas_rpc_to_guest_role`
- `stabilize_christmas_ornament_pagination`
- `revoke_direct_guest_table_access`

Tables:
- `trees`
- `ornaments`
- `tree_pin_attempts`
- `ornament_reports`

RPCs used by the app:
- `create_tree_with_pin`
- `update_tree_settings_with_pin`
- `create_ornament_with_token`
- `get_tree_page`
- `get_sender_wish`
- `delete_ornament_with_pin`
- `report_ornament`
- `get_christmas_leaderboard`

The frontend contains only the Supabase **publishable** key. Never put a `service_role` key in browser code. Owner PINs are hashed server-side. Sender receipt tokens are returned once and only their hash is stored.

## Account and moderation model

This VEXORA version uses a private owner PIN and sender receipt token, so guests can create trees and send wishes without registering an account. Reports are stored privately in Supabase for review. A separate admin moderation dashboard and account sign-in are not part of this static front-end release. Reports are stored in the private `ornament_reports` table for later review.

## Hosting

The repository has a root `CNAME` for `vexoralabs.com.lk`. The app is published from `Christmas/index.html` on `main`, with the intended route:

https://vexoralabs.com.lk/Christmas/

Keep the folder name's capital `C`. No Netlify deployment was triggered and no Netlify configuration was changed.

## Security notes

- Public access is through constrained RPCs; direct guest table reads/inserts are revoked, and the browser does not receive the database service key.
- Private wish text is returned only to the sender's receipt token or the tree owner after the opening date.
- Public visitors can read a wish after opening day only when its sender enabled public reading.
- Anonymous senders are stored/displayed as `Anonymous`.
- Tree settings and deletion require the owner PIN; repeated incorrect attempts trigger a temporary lockout.
- Reports are not readable through the public client.
