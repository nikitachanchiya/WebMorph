import mongoose from 'mongoose'

const productSchema = new mongoose.Schema({
  seedKey: { type: String, unique: true, sparse: true, immutable: true },
  name: { type: String, required: true, trim: true, maxlength: 140 },
  sku: { type: String, required: true, trim: true, uppercase: true, maxlength: 40, unique: true },
  description: { type: String, required: true, trim: true, maxlength: 1200 },
  imageUrl: { type: String, trim: true, maxlength: 1000 },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  price: { type: Number, required: true, min: 0, max: 1000000 },
  stock: { type: Number, required: true, min: 0, validate: Number.isInteger },
  lowStockThreshold: { type: Number, default: 10, min: 0, validate: Number.isInteger },
  isActive: { type: Boolean, default: true },
}, { timestamps: true })

productSchema.index({ owner: 1, name: 1 })
productSchema.index({ owner: 1, stock: 1 })
productSchema.index({ name: 'text', description: 'text', sku: 'text' })

export default mongoose.models.Product || mongoose.model('Product', productSchema)
