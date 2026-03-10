const mongoose = require('mongoose');

const DocumentSchema = new mongoose.Schema({
  application: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Application',
    required: true,
  },
  fileName: {
    type: String,
    required: true,
  },
  fileType: {
    type: String, // e.g., 'pdf', 'csv', 'xlsx'
    required: true,
  },
  filePath: {
    type: String,
    required: true,
  },
  extracted: {
    type: Boolean,
    default: false,
  }
}, { timestamps: true });

module.exports = mongoose.model('Document', DocumentSchema);
