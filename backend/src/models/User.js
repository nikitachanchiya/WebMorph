import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  seedKey: { type: String, unique: true, sparse: true, immutable: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254, unique: true },
  passwordHash: { type: String, select: false, minlength: 50 },
  googleSubject: { type: String, select: false, sparse: true, unique: true },
  role: { type: String, required: true, enum: ['owner', 'customer'], index: true },
  businessName: { type: String, trim: true, maxlength: 120 },
  wishlist: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }], default: [] },
  dashboardPreferences: {
    visibleWidgets: { type: [String], default: undefined },
    widgetOrder: { type: [String], default: undefined },
  },
  isActive: { type: Boolean, default: true },
}, { timestamps: true })

userSchema.set('toJSON', {
  transform: (_document, value) => {
    delete value.passwordHash
    delete value.seedKey
    delete value.__v
    return value
  },
})

userSchema.index({ role: 1, createdAt: -1 })

export default mongoose.models.User || mongoose.model('User', userSchema)
