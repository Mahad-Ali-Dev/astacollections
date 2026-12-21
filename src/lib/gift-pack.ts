// The gift pack (box + carry bag) is an ordinary product with this reserved SKU,
// so price, photo, stock and on/off are all managed from Admin → Products and
// the order route charges it like any other line.
export const GIFT_PACK_SKU = "GIFT-PACK";
/** Attribute name the message is stored under on the cart/order line. */
export const GIFT_MESSAGE_KEY = "Gift message";
export const GIFT_MESSAGE_MAX = 200;

export const isGiftPack = (sku: string) => sku.toUpperCase() === GIFT_PACK_SKU;
