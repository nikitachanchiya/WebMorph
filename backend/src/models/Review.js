import mongoose from 'mongoose'

const reviewSchema = new mongoose.Schema({
  seedKey: { type: String, unique: true, sparse: true, immutable: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  comment: { type: String, required: true, trim: true, maxlength: 1500 },
  isPublished: { type: Boolean, default: true },
}, { timestamps: true })

reviewSchema.index({ customer: 1, product: 1 }, { unique: true })
reviewSchema.index({ product: 1, createdAt: -1 })

export default mongoose.models.Review || mongoose.model('Review', reviewSchema)
