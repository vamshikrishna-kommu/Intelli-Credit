const mongoose = require('mongoose');

const ApplicationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  companyName: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['draft', 'documents_uploaded', 'analyzing', 'decision_ready', 'approved', 'rejected'],
    default: 'draft',
  },
  applicationDate: {
    type: Date,
    default: Date.now,
  },
  companySlug: {
    type: String,
    index: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Application', ApplicationSchema);
