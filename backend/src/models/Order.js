import mongoose from 'mongoose'

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productName: { type: String, required: true, trim: true, maxlength: 140 },
  sku: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
  quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
  unitPrice: { type: Number, required: true, min: 0 },
  lineTotal: { type: Number, required: true, min: 0 },
}, { _id: false })

const orderSchema = new mongoose.Schema({
  seedKey: { type: String, unique: true, sparse: true, immutable: true },
  orderNumber: { type: String, required: true, trim: true, unique: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  items: { type: [orderItemSchema], required: true, validate: value => value.length > 0 },
  subtotal: { type: Number, required: true, min: 0 },
  tax: { type: Number, required: true, min: 0 },
  shipping: { type: Number, required: true, min: 0 },
  totalAmount: { type: Number, required: true, min: 0 },
  currency: { type: String, default: 'INR', uppercase: true, enum: ['INR', 'USD'] },
  status: { type: String, required: true, enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'], index: true },
  placedAt: { type: Date, required: true, index: true },
  notes: { type: String, trim: true, maxlength: 500 },
}, { timestamps: true })

orderSchema.index({ owner: 1, status: 1, placedAt: -1 })
orderSchema.index({ customer: 1, placedAt: -1 })

export default mongoose.models.Order || mongoose.model('Order', orderSchema)
