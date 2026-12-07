import mongoose from 'mongoose'

const supportRequestSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  subject: { type: String, required: true, trim: true, minlength: 4, maxlength: 120 },
  topic: { type: String, required: true, enum: ['Products', 'Orders', 'Payments', 'Account', 'Other'] },
  message: { type: String, required: true, trim: true, minlength: 20, maxlength: 4000 },
  status: { type: String, enum: ['open', 'in_progress', 'closed'], default: 'open', index: true },
}, { timestamps: true })

supportRequestSchema.index({ owner: 1, createdAt: -1 })

export default mongoose.models.SupportRequest || mongoose.model('SupportRequest', supportRequestSchema)
