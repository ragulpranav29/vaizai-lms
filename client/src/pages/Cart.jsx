import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { removeFromCart, clearCart } from '../redux/cartSlice';
import api from '../services/api';

const Cart = () => {
  const cartItems = useSelector(state => state.cart.items);
  const { isAuthenticated, user } = useSelector(state => state.auth);
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const total = cartItems.reduce((sum, item) => sum + item.price, 0);

  const handleRazorpayCheckout = async (courseIds) => {
    try {
      // 1. Create Razorpay order on backend
      const response = await api.post('/payments/razorpay/order', { courseIds });
      if (!response.data || !response.data.success) {
        throw new Error('Failed to initiate Razorpay payment order.');
      }

      const { razorpayOrder, keyId, orderId } = response.data;

      // 2. Open Razorpay payment gateway modal
      const options = {
        key: keyId,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        name: 'Smart LMS',
        description: `Enrolling in ${cartItems.length} course(s)`,
        order_id: razorpayOrder.id,
        handler: async (paymentResponse) => {
          try {
            setLoading(true);
            // 3. Verify Razorpay signature and complete enrollments
            const verifyRes = await api.post('/payments/razorpay/verify', {
              razorpay_payment_id: paymentResponse.razorpay_payment_id,
              razorpay_order_id: paymentResponse.razorpay_order_id,
              razorpay_signature: paymentResponse.razorpay_signature,
              orderId
            });

            if (verifyRes.data && verifyRes.data.success) {
              dispatch(clearCart());
              // Redirect to dashboard on success
              window.location.href = '/dashboard/my-courses?payment=success';
            }
          } catch (verifyErr) {
            setError(verifyErr.response?.data?.error || 'Payment verification failed.');
          } finally {
            setLoading(false);
          }
        },
        prefill: {
          name: user?.name || 'Student',
          email: user?.email || '',
        },
        theme: {
          color: '#f59e0b',
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      setError(err.response?.data?.error || 'Razorpay checkout initialization failed.');
      setLoading(false);
    }
  };

  const handleCheckout = async () => {
    if (!isAuthenticated) {
      setError('Please log in to purchase courses.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      const courseIds = cartItems.map(item => item._id);
      await handleRazorpayCheckout(courseIds);
    } catch (err) {
      setError(err.response?.data?.error || 'Checkout failed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0f19] text-[#f8fafc] pt-24 font-sans">
      
      {/* Header */}
      <header className="fixed top-0 left-0 w-full z-50 glass-panel py-4 px-6 md:px-12 flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <Link to="/" className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#f59e0b] to-[#d97706] flex items-center justify-center font-bold text-xl text-[#0b0f19] shadow-[0_0_15px_rgba(245,158,11,0.4)]">
            Ω
          </Link>
          <span className="font-bold text-xl tracking-wider text-gradient-gold">SMART LMS</span>
        </div>
        <div className="flex space-x-6 text-sm font-medium">
          <Link to="/marketplace" className="text-gray-400 hover:text-white transition-colors">Marketplace</Link>
          <Link to="/dashboard" className="text-gray-400 hover:text-white transition-colors">Dashboard</Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12 space-y-8 animate-slide-up">
        
        <h1 className="text-3xl font-extrabold tracking-tight">Your Course Shopping Cart</h1>

        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 text-xs rounded-2xl text-red-400 font-semibold">
            ⚠️ {error} {!isAuthenticated && <Link to="/login" className="text-[#f59e0b] underline font-bold ml-1">Log In Here</Link>}
          </div>
        )}

        {cartItems.length === 0 ? (
          <div className="glass-panel p-16 text-center rounded-3xl border border-gray-800 space-y-6">
            <span className="text-5xl block">🛒</span>
            <h2 className="text-xl font-bold">Your cart is currently empty!</h2>
            <p className="text-gray-400 text-xs max-w-sm mx-auto leading-relaxed">
              Explore the educational marketplace and discover custom courses built around specialized AI Doubt assistance.
            </p>
            <Link to="/marketplace" className="inline-block px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#0b0f19] font-bold text-sm shadow-[0_4px_15px_rgba(245,158,11,0.2)]">
              Browse Marketplace
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            
            {/* Cart Items list */}
            <div className="md:col-span-2 space-y-4">
              {cartItems.map((item) => (
                <div key={item._id} className="glass-panel p-5 rounded-2xl border border-gray-800 flex justify-between items-center gap-4">
                  <div className="flex items-center space-x-4">
                    <div className="w-14 h-14 bg-slate-900 border border-gray-800 rounded-xl flex items-center justify-center text-xl">
                      📚
                    </div>
                    <div>
                      <h3 className="font-bold text-sm line-clamp-1">{item.title}</h3>
                      <span className="text-[10px] text-gray-500 uppercase font-semibold">{item.category}</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-6">
                    <span className="font-bold text-[#f59e0b]">${item.price}</span>
                    <button
                      onClick={() => dispatch(removeFromCart(item._id))}
                      className="text-gray-500 hover:text-red-400 text-xs transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Checkout Invoice Widget */}
            <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl"></div>
              <h2 className="font-bold border-b border-gray-800 pb-3 text-sm tracking-wide uppercase text-gray-400">Checkout Invoice</h2>
              
              <div className="space-y-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-400">Total Items:</span>
                  <span className="font-semibold text-gray-200">{cartItems.length}</span>
                </div>
                <div className="flex justify-between text-sm border-t border-gray-800/60 pt-3">
                  <span className="font-bold text-gray-300">Total Cost:</span>
                  <span className="font-extrabold text-gradient-gold">${total}</span>
                </div>
              </div>

              <button
                onClick={handleCheckout}
                disabled={loading}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#0b0f19] font-bold text-sm hover:opacity-90 shadow-[0_4px_15px_rgba(245,158,11,0.2)] transition-opacity"
              >
                {loading ? 'Processing Checkout...' : 'Pay via Razorpay'}
              </button>
            </div>

          </div>
        )}

      </main>
    </div>
  );
};

export default Cart;
