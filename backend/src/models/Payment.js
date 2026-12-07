import mongoose from 'mongoose'

const paymentSchema = new mongoose.Schema({
  seedKey: { type: String, unique: true, sparse: true, immutable: true },
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, default: 'INR', uppercase: true, enum: ['INR', 'USD'] },
  method: { type: String, required: true, enum: ['card', 'bank_transfer', 'wallet'] },
  status: { type: String, required: true, enum: ['pending', 'succeeded', 'failed', 'refunded'], index: true },
  transactionId: { type: String, trim: true, unique: true, sparse: true },
  paidAt: { type: Date, default: null, index: true },
}, { timestamps: true })

paymentSchema.index({ status: 1, paidAt: -1 })

export default mongoose.models.Payment || mongoose.model('Payment', paymentSchema)
