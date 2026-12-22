import mongoose from 'mongoose'

const activityTypes = ['contact_opened', 'comment_added', 'status_changed']

const channels = ['telegram', 'whatsapp', 'email', 'phone', 'sms', 'vk', 'copy']

const activitySchema = new mongoose.Schema(
  {
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: activityTypes,
      required: true,
    },
    channel: {
      type: String,
      enum: channels,
      default: null,
    },
    comment: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
    versionKey: false,
  },
)

activitySchema.index({ leadId: 1, createdAt: -1 })

const Activity = mongoose.models.Activity || mongoose.model('Activity', activitySchema)

export { activityTypes, channels }
export default Activity
