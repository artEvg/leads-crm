import mongoose from 'mongoose'

const siteTypes = ['none', 'own_site', 'constructor', 'link_page', 'social', 'booking', 'dead']

const leadStatuses = ['new', 'written', 'replied', 'interested', 'meeting', 'rejected']

const leadSchema = new mongoose.Schema(
  {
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
      maxlength: 300,
    },
    description: { type: String, default: '' },
    categories: { type: [String], default: [] },
    address: { type: String, default: '' },
    addressComment: { type: String, default: '' },
    postalCode: { type: String, default: '' },
    district: { type: String, default: '' },
    city: { type: String, default: '' },
    region: { type: String, default: '' },
    workHours: { type: String, default: '' },
    rating: { type: Number, default: null },
    reviewsCount: { type: Number, default: null },
    phone1: { type: String, default: '' },
    phone2: { type: String, default: '' },
    phone3: { type: String, default: '' },
    email1: { type: String, default: '' },
    email2: { type: String, default: '' },
    website1: { type: String, default: '' },
    website2: { type: String, default: '' },
    website3: { type: String, default: '' },
    vk: { type: String, default: '' },
    whatsapp1: { type: String, default: '' },
    whatsapp2: { type: String, default: '' },
    whatsapp3: { type: String, default: '' },
    viber: { type: String, default: '' },
    telegram1: { type: String, default: '' },
    telegram2: { type: String, default: '' },
    youtube: { type: String, default: '' },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    twoGisUrl: { type: String, default: null },
    type: { type: String, default: '' },
    siteType: {
      type: String,
      enum: siteTypes,
      default: 'none',
    },
    score: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    scoreDetails: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({}),
    },
    status: {
      type: String,
      enum: leadStatuses,
      default: 'new',
    },
    comment: { type: String, default: '' },
    lastContactAt: { type: Date, default: null },
    nextFollowUpAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

leadSchema.index(
  { projectId: 1, twoGisUrl: 1 },
  {
    unique: true,
    partialFilterExpression: {
      twoGisUrl: { $type: 'string' },
    },
  },
)

leadSchema.index({ projectId: 1, status: 1 })
leadSchema.index({ projectId: 1, score: -1 })
leadSchema.index({ projectId: 1, city: 1 })
leadSchema.index({ name: 'text', address: 'text' })

const Lead = mongoose.models.Lead || mongoose.model('Lead', leadSchema)

export { leadStatuses, siteTypes }
export default Lead
