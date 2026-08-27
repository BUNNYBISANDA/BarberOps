import Stripe from "stripe";

// No apiVersion pinned here on purpose — the installed SDK's built-in
// default is current as of setup. Pin explicitly only if you need to freeze
// behavior against future SDK upgrades.
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
