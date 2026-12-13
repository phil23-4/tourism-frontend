// Tour pricing.
//
// The API defines `priceDiscount` as the *discounted price*, not a discount
// amount (booking uses `priceDiscount ?? price`). Reading it as an amount
// showed "$45 with $85 struck through" for a $40 tour.

export function getTourPricing(tour = {}) {
  const price = Number(tour.price);
  const discountedPrice = Number(tour.priceDiscount);
  const hasValidPrice = Number.isFinite(price) && price >= 0;
  const hasValidDiscount =
    Number.isFinite(discountedPrice) &&
    discountedPrice > 0 &&
    (!hasValidPrice || discountedPrice < price);

  const current = hasValidDiscount ? discountedPrice : hasValidPrice ? price : null;
  const original = hasValidDiscount ? price : null;

  return {
    current,
    original,
    saving: original != null && current != null ? Math.max(0, original - current) : 0,
    hasDiscount: hasValidDiscount,
  };
}
