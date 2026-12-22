import mongoose from 'mongoose'

const settingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    senderName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    site: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    category: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

const Setting = mongoose.models.Setting || mongoose.model('Setting', settingSchema)

export default Setting
