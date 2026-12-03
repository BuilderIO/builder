type LookupBody = {
  resource: 'products' | 'categories';
  query?: string;
  filter?: string;
  pageSize?: number;
  startIndex?: number;
};

type KiboClientConfig = {
  /** Builder's authenticated plugin-proxy URL for this space and plugin. */
  lookupUrl: string;
  getAuthHeaders: () => Record<string, string>;
  onError?: (error: Error) => void;
};

/**
 * The shared secret stays on the Builder server: it fetches the Kibo token and runs the
 * product and category searches, so the browser never sees either.
 */
export class KiboClient {
  constructor(private config: KiboClientConfig) {}

  async performSearch(body: LookupBody) {
    const response = await fetch(this.config.lookupUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...this.config.getAuthHeaders() },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const error = new Error(data?.message || `Kibo lookup failed (${response.status})`);
      this.config.onError?.(error);
      throw error;
    }
    return data;
  }

  async performProductSearch(searchOptions: Omit<LookupBody, 'resource'>) {
    return this.performSearch({ resource: 'products', ...searchOptions });
  }

  async getItemsByProductCode(items: string[] = []) {
    const filter = items.map(productCode => `productCode eq ${productCode}`).join(' or ');
    try {
      const result = await this.performSearch({ resource: 'products', filter });
      return result.items;
    } catch (error) {
      console.error(error);
    }
  }

  async performCategorySearch(searchOptions: { filter?: string }) {
    return this.performSearch({ resource: 'categories', ...searchOptions });
  }

  async getItemsByCategoryCode(items: string[] = []) {
    const filter = items.map(categoryCode => `categoryCode eq ${categoryCode}`).join(' or ');
    try {
      const result = await this.performSearch({ resource: 'categories', filter });
      return result.items;
    } catch (error) {
      console.error(error);
    }
  }
}
