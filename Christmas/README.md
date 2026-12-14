# VEXORA Christmas Tree 3D

Public page: https://vexoralabs.com.lk/Christmas/

This is a standalone static app in `Christmas/index.html`. It uses Three.js for the interactive 3D tree and Supabase JS v2 for persistence. It does not require Netlify, a Node build, or a server-side API route.

## Features
- Create a personal tree with a selected visual theme and 4-digit owner PIN.
- Share a unique tree URL using `?tree=<slug>`.
- Add ornaments with sender names, colours, types, and a private wish.
- Live updates through Supabase Broadcast.
- Owner PIN-protected ornament deletion with server-side attempt lockout.
- Wish text stays hidden until the Supabase server date reaches 2026-12-25.
- Responsive layout and complete English/Sinhala page labels and headings.
- Theme preview updates immediately when selecting a tree style.
- Native device sharing where supported, with clipboard fallback.
- Graceful fallback if WebGL is unavailable; Supabase-backed tree actions remain available.

## Supabase
Project: `Christmas` (`ttsjvefpektbpjhnpsfk`, region `eu-west-2`).

The migration `vexora_christmas_tree_3d` has been applied, followed by `disable_public_christmas_preview_bypass`. It creates `trees`, `ornaments`, and `tree_pin_attempts`, plus the RPCs `create_tree_with_pin`, `get_tree_with_ornaments`, and `delete_ornament_with_pin`.

The frontend contains only the Supabase **publishable** key. It is designed to be public; RLS, column grants, and RPC checks protect the database. Never replace it with a `service_role` key.

## Hosting
The repository has a root `CNAME` for `vexoralabs.com.lk`. The page lives at `Christmas/index.html` on `main`, so the intended public route is `https://vexoralabs.com.lk/Christmas/` when the root site publisher serves the repository root. Keep the folder name's capital `C` when using the path. No Netlify deployment was triggered and no Netlify configuration was changed.

## Notes
- The browser's two-ornament limit is a convenience limit stored in localStorage, not a strong identity-based anti-spam system.
- The owner PIN is hashed server-side using bcrypt. Five failed delete attempts trigger a 15-minute lockout for that tree.
- Realtime events contain only the tree ID and operation. Clients refetch the gated RPC; raw table-change payloads are not subscribed to.
