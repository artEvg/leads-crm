import mongoose from 'mongoose'

const industries = ['Тату-салон', 'Салон красоты', 'Барбершоп', 'Автосервис', 'Стоматология']

const projectSchema = new mongoose.Schema(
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
    industry: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    city: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    archived: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

projectSchema.index({ userId: 1, archived: 1 })
projectSchema.index({ userId: 1, createdAt: -1 })

const Project = mongoose.models.Project || mongoose.model('Project', projectSchema)

export { industries }
export default Project
