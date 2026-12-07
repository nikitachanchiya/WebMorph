import mongoose from 'mongoose'

const categorySchema = new mongoose.Schema({
  seedKey: { type: String, unique: true, sparse: true, immutable: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  slug: { type: String, required: true, trim: true, lowercase: true, unique: true, maxlength: 100 },
  description: { type: String, trim: true, maxlength: 500 },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  isActive: { type: Boolean, default: true },
}, { timestamps: true })

export default mongoose.models.Category || mongoose.model('Category', categorySchema)
