import { useState, useCallback, useMemo } from 'react';
import api from '../lib/api';
import { BasketItem, Basket, CreateSalePayload, SaleResponse, Payment } from '../types/pos';
import { Item } from '../types';

const emptyBasket: Basket = {
  items: [],
  subtotal: 0,
  taxTotal: 0,
  total: 0,
};

export function usePOS() {
  const [basket, setBasket] = useState<Basket>(emptyBasket);
  const [completedSale, setCompletedSale] = useState<SaleResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Cart modal controls
  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);
  const toggleCart = useCallback(() => setIsCartOpen((prev) => !prev), []);

  // Calculate totals from items
  const calculateTotals = useCallback((items: BasketItem[]): Basket => {
    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const taxTotal = items.reduce(
      (sum, item) => sum + item.lineTotal * (item.taxRate / 100),
      0
    );
    const total = subtotal + taxTotal;

    return {
      items,
      subtotal: Math.round(subtotal * 100) / 100,
      taxTotal: Math.round(taxTotal * 100) / 100,
      total: Math.round(total * 100) / 100,
    };
  }, []);

  // Add item to basket
  const addItem = useCallback((item: Item) => {
    setBasket((prev) => {
      const existingIndex = prev.items.findIndex((i) => i.itemId === item._id);

      let newItems: BasketItem[];

      if (existingIndex >= 0) {
        // Item exists, increment qty
        newItems = prev.items.map((i, idx) =>
          idx === existingIndex
            ? {
                ...i,
                qty: i.qty + 1,
                lineTotal: (i.qty + 1) * i.unitPrice,
              }
            : i
        );
      } else {
        // New item
        const newItem: BasketItem = {
          itemId: item._id,
          name: item.name,
          unitPrice: item.unitPrice,
          taxRate: item.taxRate,
          qty: 1,
          lineTotal: item.unitPrice,
        };
        newItems = [...prev.items, newItem];
      }

      return calculateTotals(newItems);
    });
  }, [calculateTotals]);

  // Remove item from basket
  const removeItem = useCallback((itemId: string) => {
    setBasket((prev) => {
      const newItems = prev.items.filter((i) => i.itemId !== itemId);
      return calculateTotals(newItems);
    });
  }, [calculateTotals]);

  // Increment quantity
  const incrementQty = useCallback((itemId: string) => {
    setBasket((prev) => {
      const newItems = prev.items.map((i) =>
        i.itemId === itemId
          ? {
              ...i,
              qty: i.qty + 1,
              lineTotal: (i.qty + 1) * i.unitPrice,
            }
          : i
      );
      return calculateTotals(newItems);
    });
  }, [calculateTotals]);

  // Decrement quantity
  const decrementQty = useCallback((itemId: string) => {
    setBasket((prev) => {
      const item = prev.items.find((i) => i.itemId === itemId);
      if (!item) return prev;

      if (item.qty <= 1) {
        // Remove item if qty would be 0
        const newItems = prev.items.filter((i) => i.itemId !== itemId);
        return calculateTotals(newItems);
      }

      const newItems = prev.items.map((i) =>
        i.itemId === itemId
          ? {
              ...i,
              qty: i.qty - 1,
              lineTotal: (i.qty - 1) * i.unitPrice,
            }
          : i
      );
      return calculateTotals(newItems);
    });
  }, [calculateTotals]);

  // Clear basket
  const clearBasket = useCallback(() => {
    setBasket(emptyBasket);
    setCompletedSale(null);
    setError(null);
  }, []);

  // Process sale with split payment support
  const processSale = useCallback(async (
    payments: Payment[],
    customerName?: string
  ) => {
    if (basket.items.length === 0) {
      setError('Basket is empty');
      return null;
    }

    setLoading(true);
    setError(null);

    try {
      // Determine primary payment method (highest amount)
      const primaryPayment = payments.reduce((a, b) => a.amount > b.amount ? a : b);
      
      const payload: CreateSalePayload = {
        items: basket.items.map((item) => ({
          itemId: item.itemId,
          qty: item.qty,
        })),
        paymentMethod: primaryPayment.method,
        payments: payments.length > 1 ? payments : undefined,
        customerName: customerName?.trim() || undefined,
      };

      const response = await api.post<{ success: boolean; sale: SaleResponse; message: string }>(
        '/sales',
        payload
      );

      if (response.data.success && response.data.sale) {
        // Add payments info to the response for receipt display
        const saleWithPayments: SaleResponse = {
          ...response.data.sale,
          payments: payments,
          change: payments.reduce((sum, p) => sum + p.amount, 0) - basket.total,
        };
        setCompletedSale(saleWithPayments);
        setBasket(emptyBasket);
        setIsCartOpen(false);
        return saleWithPayments;
      }

      throw new Error('Failed to process sale');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to process sale';
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, [basket.items, basket.total]);

  // Clear completed sale
  const clearCompletedSale = useCallback(() => {
    setCompletedSale(null);
  }, []);

  // Item count in basket
  const itemCount = useMemo(() => {
    return basket.items.reduce((sum, item) => sum + item.qty, 0);
  }, [basket.items]);

  return {
    basket,
    completedSale,
    loading,
    error,
    itemCount,
    isCartOpen,
    openCart,
    closeCart,
    toggleCart,
    addItem,
    removeItem,
    incrementQty,
    decrementQty,
    clearBasket,
    processSale,
    clearCompletedSale,
  };
}

export default usePOS;
