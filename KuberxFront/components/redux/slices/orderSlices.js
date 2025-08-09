// redux/slices/orderSlice.js
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  OrderBook: [], // Pending orders
  CompletedOrders: [], // Successfully executed orders
  CancelledOrders: [], // Cancelled orders
};

const orderSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    // Add a new pending order
    addOrder: (state, action) => {
      const order = {
        ...action.payload,
        id: action.payload.id || Date.now(),
        status: 'PENDING',
        createdAt: new Date().toISOString(),
      };
      state.OrderBook.push(order);
    },

    // Complete an order (move from pending to completed)
    completeOrder: (state, action) => {
      const orderId = action.payload.id;
      
      // Remove from pending orders
      state.OrderBook = state.OrderBook.filter(order => order.id !== orderId);
      
      // Add to completed orders
      const completedOrder = {
        ...action.payload,
        status: 'COMPLETED',
        completedAt: new Date().toISOString(),
      };
      state.CompletedOrders.unshift(completedOrder);
    },

    // Cancel an order (move from pending to cancelled)
    cancelOrder: (state, action) => {
      const orderId = action.payload.id;
      
      // Remove from pending orders
      const orderIndex = state.OrderBook.findIndex(order => order.id === orderId);
      if (orderIndex !== -1) {
        const cancelledOrder = {
          ...state.OrderBook[orderIndex],
          ...action.payload,
          status: 'CANCELLED',
          cancelledAt: new Date().toISOString(),
        };
        
        state.OrderBook.splice(orderIndex, 1);
        state.CancelledOrders.unshift(cancelledOrder);
      }
    },

    // Cancel all pending orders (used when market closes)
    cancelAllOrders: (state, action) => {
      const cancelReason = action.payload?.cancelReason || 'Market Closed';
      const cancelledAt = new Date().toISOString();
      
      // Move all pending orders to cancelled
      state.OrderBook.forEach(order => {
        const cancelledOrder = {
          ...order,
          status: 'CANCELLED',
          cancelReason,
          cancelledAt,
        };
        state.CancelledOrders.unshift(cancelledOrder);
      });
      
      // Clear pending orders
      state.OrderBook = [];
    },

    // Update an existing pending order
    updateOrder: (state, action) => {
      const orderId = action.payload.id;
      const orderIndex = state.OrderBook.findIndex(order => order.id === orderId);
      
      if (orderIndex !== -1) {
        state.OrderBook[orderIndex] = {
          ...state.OrderBook[orderIndex],
          ...action.payload,
          updatedAt: new Date().toISOString(),
        };
      }
    },

    // Remove a specific order from pending (without moving to cancelled)
    removeOrder: (state, action) => {
      const orderId = action.payload;
      state.OrderBook = state.OrderBook.filter(order => order.id !== orderId);
    },

    // Clear all orders (reset state)
    clearAllOrders: (state) => {
      state.OrderBook = [];
      state.CompletedOrders = [];
      state.CancelledOrders = [];
    },

    // Clear only completed orders
    clearCompletedOrders: (state) => {
      state.CompletedOrders = [];
    },

    // Clear only cancelled orders
    clearCancelledOrders: (state) => {
      state.CancelledOrders = [];
    },

    // Execute limit order (when limit price is reached)
    executeLimitOrder: (state, action) => {
      const orderId = action.payload.id;
      const executionData = action.payload;
      
      // Find and remove from pending
      const orderIndex = state.OrderBook.findIndex(order => order.id === orderId);
      if (orderIndex !== -1) {
        const executedOrder = {
          ...state.OrderBook[orderIndex],
          ...executionData,
          status: 'COMPLETED',
          executedAt: new Date().toISOString(),
        };
        
        state.OrderBook.splice(orderIndex, 1);
        state.CompletedOrders.unshift(executedOrder);
      }
    },

    // Bulk update orders (useful for market status changes)
    bulkUpdateOrders: (state, action) => {
      const updates = action.payload;
      state.OrderBook = state.OrderBook.map(order => ({
        ...order,
        ...updates,
        updatedAt: new Date().toISOString(),
      }));
    },

    // Add completed order directly (for immediate executions)
    addCompletedOrder: (state, action) => {
      const order = {
        ...action.payload,
        id: action.payload.id || Date.now(),
        status: 'COMPLETED',
        completedAt: new Date().toISOString(),
      };
      state.CompletedOrders.unshift(order);
    },

    // Process market orders (execute immediately if market is open)
    processMarketOrder: (state, action) => {
      const order = action.payload;
      
      // Market orders are executed immediately, so add directly to completed
      const completedOrder = {
        ...order,
        id: order.id || Date.now(),
        status: 'COMPLETED',
        executedPrice: order.price,
        executedAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
      };
      
      state.CompletedOrders.unshift(completedOrder);
    },

    // Set order status
    setOrderStatus: (state, action) => {
      const { id, status } = action.payload;
      const order = state.OrderBook.find(order => order.id === id);
      
      if (order) {
        order.status = status;
        order.updatedAt = new Date().toISOString();
      }
    },

    // Rehydrate state (useful for persistence)
    rehydrateOrders: (state, action) => {
      const { OrderBook, CompletedOrders, CancelledOrders } = action.payload;
      
      state.OrderBook = OrderBook || [];
      state.CompletedOrders = CompletedOrders || [];
      state.CancelledOrders = CancelledOrders || [];
    },
  },
});

export const {
  addOrder,
  completeOrder,
  cancelOrder,
  cancelAllOrders,
  updateOrder,
  removeOrder,
  clearAllOrders,
  clearCompletedOrders,
  clearCancelledOrders,
  executeLimitOrder,
  bulkUpdateOrders,
  addCompletedOrder,
  processMarketOrder,
  setOrderStatus,
  rehydrateOrders,
} = orderSlice.actions;

// Selectors
export const selectPendingOrders = (state) => state.orders.OrderBook;
export const selectCompletedOrders = (state) => state.orders.CompletedOrders;
export const selectCancelledOrders = (state) => state.orders.CancelledOrders;
export const selectOrderById = (state, orderId) => 
  state.orders.OrderBook.find(order => order.id === orderId);
export const selectTotalPendingValue = (state) => 
  state.orders.OrderBook.reduce((total, order) => total + (order.price * order.quantity), 0);

export default orderSlice.reducer;