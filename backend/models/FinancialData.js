const mongoose = require('mongoose');

const FinancialDataSchema = new mongoose.Schema({
  application: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Application',
    required: true,
  },
  revenue: { type: Number, default: 0 },
  netProfit: { type: Number, default: 0 },
  totalDebt: { type: Number, default: 0 },
  operatingCashFlow: { type: Number, default: 0 },
  bankCredits: { type: Number, default: 0 },
  expenses: { type: Number, default: 0 },
  
  // Calculated Ratios
  profitMargin: { type: Number, default: 0 },
  debtToRevenueRatio: { type: Number, default: 0 },
  leverageRatio: { type: Number, default: 0 },
  cashFlowStability: { type: String, enum: ['high', 'medium', 'low', 'negative'], default: 'medium' },
  
  scale: { type: String, enum: ['MSME', 'Corporate'], default: 'MSME' }
}, { timestamps: true });

module.exports = mongoose.model('FinancialData', FinancialDataSchema);
