const mongoose = require('mongoose');

const CreditDecisionSchema = new mongoose.Schema({
  application: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Application',
    required: true,
  },
  score: { type: Number, required: true },
  
  riskLevel: { 
    type: String, 
    enum: ['Low Risk', 'Medium Risk', 'High Risk'], 
    required: true 
  },
  
  recommendation: {
    approved: { type: Boolean, required: true },
    maxLoanLimit: { type: Number, default: 0 },
    interestRate: { type: Number, default: 0 },
    tenureMonths: { type: Number, default: 12 }
  },
  
  fiveCs: {
    character: { type: String },
    capacity: { type: String },
    capital: { type: String },
    collateral: { type: String },
    conditions: { type: String }
  },
  
  riskFlags: [{ type: String }],
  
  aiInsights: [{
    type: { type: String },
    message: { type: String }
  }],

  fraudFlags: [{
    type: { type: String },
    message: { type: String }
  }],

  industryComparison: {
    profitMargin: { company: Number, industry: Number, status: String },
    debtRatio: { company: Number, industry: Number, status: String },
    cashFlowRatio: { company: Number, industry: Number, status: String }
  },

  history: [{
    score: { type: Number },
    date: { type: Date }
  }],
  
  camReportGenerated: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('CreditDecision', CreditDecisionSchema);
