import mongoose from 'mongoose'

const templateSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

templateSchema.index({ userId: 1, projectId: 1, createdAt: -1 })

const Template = mongoose.models.Template || mongoose.model('Template', templateSchema)

export default Template
