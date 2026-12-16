import { cartArraySchema, type CartItem } from "@/lib/validators/catalogue";
import type { ProductDTO } from "@/types/catalogue";

const CART_STORAGE_KEY = "luxx_cart";

export function readCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    const result = cartArraySchema.safeParse(parsed);
    return result.success ? result.data : [];
  } catch {
    return [];
  }
}

export function writeCart(items: CartItem[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("luxx-cart-updated"));
}

export function addProductToCart(product: ProductDTO, quantity = 1): CartItem[] {
  const current = readCart();
  const existing = current.find((item) => item.productId === product.id);
  const maxQty = Math.max(0, product.stockQuantity);

  if (maxQty === 0) {
    return current;
  }

  let updated: CartItem[];
  if (existing) {
    updated = current.map((item) =>
      item.productId === product.id
        ? { ...item, quantity: Math.min(maxQty, item.quantity + quantity) }
        : item,
    );
  } else {
    updated = [
      ...current,
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        priceCents: product.priceCents,
        currency: product.currency,
        imageUrl: product.imageUrl,
        volumeLabel: product.volumeLabel,
        quantity: Math.min(maxQty, Math.max(1, quantity)),
      },
    ];
  }

  writeCart(updated);
  return updated;
}

export function updateCartItemQuantity(productId: number, quantity: number): CartItem[] {
  const current = readCart();
  const updated =
    quantity <= 0
      ? current.filter((item) => item.productId !== productId)
      : current.map((item) =>
          item.productId === productId ? { ...item, quantity: Math.min(99, quantity) } : item,
        );
  writeCart(updated);
  return updated;
}

export function removeCartItem(productId: number): CartItem[] {
  const updated = readCart().filter((item) => item.productId !== productId);
  writeCart(updated);
  return updated;
}

export function clearCart(): void {
  writeCart([]);
}
