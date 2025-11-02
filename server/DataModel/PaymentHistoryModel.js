
import mongoose from 'mongoose';

const paymentHistorySchema = new mongoose.Schema({
  userId: {
    type: String,
    ref: 'User',
    required: true
  },
  paypalOrderId: {
    type: String,
    required: true,
    unique: true
  },
  paypalPaymentId: {
    type: String,
    default: null
  },
  paymentMethod: {
    type: String,
   
    default: 'paypal'
  },
  packageType: {
    type: String,
    required: true
  },
  packageDuration: {
    type: String,
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    default: 'USD'
  },
  status: {
    type: String,
    default: 'pending'
  },
  paymentDate: {
    type: Date,
    default: Date.now
  },
  completedAt: {
    type: Date,
    default: null
  },
  cancelledAt: {
    type: Date,
    default: null
  },
  paypalDetails: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  stripeIcon: {
    type: String,
    default: null
  },
  ipAddress: {
    type: String,
    default: null
  },
  userAgent: {
    type: String,
    default: null
  }
}, {
  timestamps: true
});



export default mongoose.model('PaymentHistory', paymentHistorySchema);
