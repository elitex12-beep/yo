# Project memory

## Product intent & audience

- Ilam Organic — e-commerce store for organic Nepali hill products (tea, honey, cardamom, chili, kiwi), modeled on ilamorganic.site / ilamorganic.com / ilamorganic.com.np (domains connected at publish time).
- Interactive prototype with production ambitions: real database persistence, admin panel, and hardened security.
- Two user surfaces: public storefront (browse, cart, cash-on-delivery checkout) and admin panel ("Store admin" link in footer; first created account becomes owner).

## Brand personality & voice

- Warm, organic, premium-local; hero opens on full-screen tea-hills photography with a story-driven "About us" section.
- Friendly plain-language tone in user-facing copy.

## Visual design & UX direction

- Immersive hero with slow fades and scroll-triggered motion (user's "advanced emotion level" interpreted as advanced animation/effects — unconfirmed).
- Product grid with search, category filter, product detail popup, cart drawer, checkout flow.
- Footer lists all three domains plus admin entry point.
- Built with React + Vite, Tailwind classes, lucide-react icons, `@/` path alias (per `.bolt/prompt`).

## Decisions, constraints & rationale

- Database-backed: products, orders, site settings, security/threat logs, image storage.
- Admin can: add/edit products, upload photos, manage stock and orders, edit homepage text/hero image, toggle maintenance mode.
- Security model: server-side price/stock validation on every order; per-network order rate limits (admin-configurable); hidden honeypot field in checkout to trap bots; admin IP blocklist with threat log; sign-in lockout after 5 failed attempts.
- Checkout is cash-on-delivery; no payment gateway yet.
- Code-level security checks pass; build verified.

## Open questions & assumptions

- "Emotion level, like advanced" assumed to mean advanced animation/effects — needs user confirmation.
- End-to-end UI flows not click-tested; user should verify in preview.
- Database platform usage limits still apply — "no rate limitations ever" cannot be fully guaranteed; communicated to user.
- Payment methods beyond cash-on-delivery not yet requested or built.