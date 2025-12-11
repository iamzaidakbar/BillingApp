import { useState, useCallback, useMemo } from 'react';
import api from '../lib/api';
import showToast from '../lib/toast';
import { BasketItem, Basket, CreateSalePayload, SaleResponse, Payment, StockValidation } from '../types/pos';
import { Item } from '../types';

const emptyBasket: Basket = {
  items: [],
  subtotal: 0,
  taxTotal: 0,
  total: 0,
};

// Low stock threshold
const LOW_STOCK_THRESHOLD = 5;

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

  // Check stock availability for an item
  const checkStockAvailability = useCallback((
    item: Item,
    currentQtyInCart: number,
    additionalQty: number = 1
  ): StockValidation => {
    const requestedTotal = currentQtyInCart + additionalQty;
    
    if (requestedTotal > item.stockLevel) {
      return {
        isValid: false,
        itemName: item.name,
        available: item.stockLevel,
        requested: requestedTotal,
      };
    }
    
    return { isValid: true };
  }, []);

  // Add item to basket with stock validation
  const addItem = useCallback((item: Item): boolean => {
    // Check if item is active
    if (!item.isActive) {
      showToast.error(`"${item.name}" is not available`);
      return false;
    }

    // Check if item is out of stock
    if (item.stockLevel <= 0) {
      showToast.error(`"${item.name}" is out of stock`);
      return false;
    }

    let success = false;

    setBasket((prev) => {
      const existingItem = prev.items.find((i) => i.itemId === item._id);
      const currentQty = existingItem?.qty || 0;

      // Validate stock
      const validation = checkStockAvailability(item, currentQty, 1);
      if (!validation.isValid) {
        showToast.warning(
          `Only ${validation.available} "${validation.itemName}" available in stock`
        );
        return prev;
      }

      success = true;
      let newItems: BasketItem[];

      if (existingItem) {
        // Item exists, increment qty
        newItems = prev.items.map((i) =>
          i.itemId === item._id
            ? {
                ...i,
                qty: i.qty + 1,
                lineTotal: (i.qty + 1) * i.unitPrice,
              }
            : i
        );
      } else {
        // New item - show low stock warning if applicable
        if (item.stockLevel <= LOW_STOCK_THRESHOLD) {
          showToast.warning(`Low stock: Only ${item.stockLevel} "${item.name}" left`);
        }

        const newItem: BasketItem = {
          itemId: item._id,
          name: item.name,
          unitPrice: item.unitPrice,
          taxRate: item.taxRate,
          qty: 1,
          lineTotal: item.unitPrice,
          stockLevel: item.stockLevel,
        };
        newItems = [...prev.items, newItem];
      }

      return calculateTotals(newItems);
    });

    return success;
  }, [calculateTotals, checkStockAvailability]);

  // Remove item from basket
  const removeItem = useCallback((itemId: string) => {
    setBasket((prev) => {
      const newItems = prev.items.filter((i) => i.itemId !== itemId);
      return calculateTotals(newItems);
    });
  }, [calculateTotals]);

  // Increment quantity with stock validation
  const incrementQty = useCallback((itemId: string, stockLevel?: number): boolean => {
    let success = false;

    setBasket((prev) => {
      const item = prev.items.find((i) => i.itemId === itemId);
      if (!item) return prev;

      // Use provided stockLevel or item's stored stockLevel
      const availableStock = stockLevel ?? item.stockLevel;
      
      // Validate stock
      if (item.qty + 1 > availableStock) {
        showToast.warning(
          `Only ${availableStock} "${item.name}" available in stock`
        );
        return prev;
      }

      success = true;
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

    return success;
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

  // Validate entire cart before sale
  const validateCart = useCallback((items: Item[]): StockValidation => {
    // Create item map for quick lookup
    const itemMap = new Map(items.map(i => [i._id, i]));

    for (const cartItem of basket.items) {
      const item = itemMap.get(cartItem.itemId);
      if (!item) {
        return {
          isValid: false,
          itemName: cartItem.name,
          available: 0,
          requested: cartItem.qty,
        };
      }

      if (cartItem.qty > item.stockLevel) {
        return {
          isValid: false,
          itemName: item.name,
          available: item.stockLevel,
          requested: cartItem.qty,
        };
      }
    }

    return { isValid: true };
  }, [basket.items]);

  // Process sale with split payment support
  const processSale = useCallback(async (
    payments: Payment[],
    customerName: string
  ) => {
    // Validate customerName
    if (!customerName || customerName.trim().length < 2) {
      showToast.error('Customer name is required (minimum 2 characters)');
      setError('Customer name is required');
      return null;
    }
    // Validate basket is not empty
    if (basket.items.length === 0) {
      showToast.error('Cart is empty');
      setError('Cart is empty');
      return null;
    }

    // Validate payments
    const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
    if (totalPaid < basket.total) {
      showToast.error(`Payment insufficient. Need ${(basket.total - totalPaid).toFixed(2)} more`);
      return null;
    }

    // Validate payment amounts
    for (const payment of payments) {
      if (payment.amount <= 0) {
        showToast.error('Payment amounts must be greater than 0');
        return null;
      }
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
        customerName: customerName.trim(),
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
        
        showToast.success(`Sale completed! Invoice: ${response.data.sale.invoiceNumber}`);
        return saleWithPayments;
      }

      throw new Error(response.data.message || 'Failed to process sale');
    } catch (err: unknown) {
      let message = 'Failed to process sale';
      
      if (err instanceof Error) {
        message = err.message;
      }
      
      // Extract error message from axios error
      if (typeof err === 'object' && err !== null && 'response' in err) {
        const axiosError = err as { response?: { data?: { message?: string } } };
        if (axiosError.response?.data?.message) {
          message = axiosError.response.data.message;
        }
      }

      setError(message);
      showToast.error(message);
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

  // Get quantity of specific item in cart
  const getItemQtyInCart = useCallback((itemId: string): number => {
    const item = basket.items.find((i) => i.itemId === itemId);
    return item?.qty || 0;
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
    validateCart,
    getItemQtyInCart,
  };
}

export default usePOS;
