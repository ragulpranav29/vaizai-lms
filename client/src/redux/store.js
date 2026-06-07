import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import cartReducer from './cartSlice';
import liveClassReducer from './liveClassSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    cart: cartReducer,
    liveClass: liveClassReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false, // Prevents warning alerts for custom socket/webrtc stream types
    }),
});
export default store;
