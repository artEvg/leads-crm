import mongoose from 'mongoose'

const importBatchSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    filename: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    totalRows: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    importedRows: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    skippedRows: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    errorRows: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    errors: {
      type: [
        {
          row: Number,
          message: String,
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

importBatchSchema.index({ projectId: 1, createdAt: -1 })

const ImportBatch = mongoose.models.ImportBatch || mongoose.model('ImportBatch', importBatchSchema)

export default ImportBatch
