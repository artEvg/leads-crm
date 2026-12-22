import mongoose from 'mongoose'

const industrySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    nameKey: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

industrySchema.index({ userId: 1, nameKey: 1 }, { unique: true })
industrySchema.index({ userId: 1, createdAt: -1 })

const Industry = mongoose.models.Industry || mongoose.model('Industry', industrySchema)

export default Industry
