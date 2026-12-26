import { PRODUCT_CTA_EVENT } from "@/config/featuredProduct";

/** Products shown as "Coming next". Keep the ids in step with $nextProducts in api/leads.php. */
export const nextProducts = [
  { id: "flipcards", label: "Flipcards" },
  { id: "poster", label: "Poster" },
] as const;

export type NextProductId = (typeof nextProducts)[number]["id"];

export type ProductCtaDetail = { nextProduct?: NextProductId };

/** Opens the preorder form with the visitor's vote already chosen. */
export function voteForNextProduct(nextProduct: NextProductId) {
  window.dispatchEvent(new CustomEvent<ProductCtaDetail>(PRODUCT_CTA_EVENT, { detail: { nextProduct } }));
}
