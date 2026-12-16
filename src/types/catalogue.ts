export interface CategoryDTO {
  id: number;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
  productCount?: number;
}

export interface ProductDTO {
  id: number;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  priceCents: number;
  currency: string;
  stockQuantity: number;
  imageUrl: string;
  isActive: boolean;
  isFeatured: boolean;
  volumeLabel: string;
  createdAt: string;
}

export interface PaginatedProductsResult {
  items: ProductDTO[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
