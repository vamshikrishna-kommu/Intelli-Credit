const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pdf = require('pdf-parse');
const xlsx = require('xlsx');
const tesseract = require('tesseract.js');
const { GoogleGenAI } = require('@google/genai');
const { protect } = require('../middleware/authMiddleware');

const Application = require('../models/Application');
const Document = require('../models/Document');
const FinancialData = require('../models/FinancialData');
const CreditDecision = require('../models/CreditDecision');
const benchmarks = require('../config/benchmarks');

const slugify = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// Configure Multer
if (!fs.existsSync('uploads/')) fs.mkdirSync('uploads/');
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

const ai = process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'AIzaSy...Your-API-Key-Here' 
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) 
  : null;

// --- NUMBER NORMALIZATION ---
function normalizeNumber(value) {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  
  let str = String(value).trim().toLowerCase();
  // Remove currency symbols and commas
  str = str.replace(/[₹$,]/g, '');
  
  let multiplier = 1;
  if (str.includes('cr') || str.includes('crore')) {
    multiplier = 10000000;
  } else if (str.includes('lakh') || str.includes('lac')) {
    multiplier = 100000;
  } else if (str.includes('k')) {
    multiplier = 1000;
  } else if (str.includes('m') || str.includes('million')) {
    multiplier = 1000000;
  }
  
  // Extract the numeric part (e.g. 2.4 from "2.4 cr")
  const match = str.match(/[-+]?[0-9]*\.?[0-9]+/);
  if (!match) return 0;
  
  const num = parseFloat(match[0]) * multiplier;
  return Number.isFinite(num) ? num : 0;
}

// --- EXTRACTION PIPELINE ---
async function extractFinancialsWithAI(textContent) {
  const fallbackParse = (text) => {
    console.log("[SYSTEM] Local NLP Fallback Engine / Regex Active...");
    const extractNum = (regexes) => {
      for (let regex of regexes) {
        const match = text.match(regex);
        if (match) return normalizeNumber(match[1]);
      }
      return 0;
    };
    
    let revenue = extractNum([/revenue.*?(?:rs|inr|₹|$)?\s*([\d,]+(?:\.\d+)?(?:\s*(?:cr|lakhs|lacs|k|m))?)/i, /turnover.*?(?:rs|inr|₹|$)?\s*([\d,]+(?:\.\d+)?(?:\s*(?:cr|lakhs|lacs|k|m))?)/i, /sales.*?(?:rs|inr|₹|usd|\$)?\s*([\d,]+(?:\.\d+)?(?:\s*(?:cr|lakhs|lacs|k|m))?)/i]);
    let netProfit = extractNum([/net profit.*?(?:rs|inr|₹|$)?\s*([\d,]+(?:\.\d+)?(?:\s*(?:cr|lakhs|lacs|k|m))?)/i]);
    let totalDebt = extractNum([/total debt.*?(?:rs|inr|₹|$)?\s*([\d,]+(?:\.\d+)?(?:\s*(?:cr|lakhs|lacs|k|m))?)/i, /borrowings.*?(?:rs|inr|₹|$)?\s*([\d,]+(?:\.\d+)?(?:\s*(?:cr|lakhs|lacs|k|m))?)/i]);
    let operatingCashFlow = extractNum([/operating cash flow.*?(?:rs|inr|₹|$)?\s*([\d,]+(?:\.\d+)?(?:\s*(?:cr|lakhs|lacs|k|m))?)/i, /cash flow.*?(?:rs|inr|₹|$)?\s*([\d,]+(?:\.\d+)?(?:\s*(?:cr|lakhs|lacs|k|m))?)/i]);
    let bankCredits = extractNum([/bank credit.*?(?:rs|inr|₹|$)?\s*([\d,]+(?:\.\d+)?(?:\s*(?:cr|lakhs|lacs|k|m))?)/i]);
    let expenses = extractNum([/expense.*?(?:rs|inr|₹|$)?\s*([\d,]+(?:\.\d+)?(?:\s*(?:cr|lakhs|lacs|k|m))?)/i]);

    return { financials: { revenue: revenue||0, netProfit: netProfit||0, totalDebt: totalDebt||0, operatingCashFlow: operatingCashFlow||0, bankCredits: bankCredits||0, expenses: expenses||0 } };
  };

  if (!ai) return fallbackParse(textContent);

  try {
    const prompt = `
      You are a precise financial data extraction AI. Extract the primary financial metrics from the document below.
      IMPORTANT: Return ONLY valid JSON matching this exact structure. 
      The output must contain PURE NUMBERS ONLY. DO NOT include "Cr", "Lakhs", or currency symbols in the JSON output. 
      Convert any Cr, Lakhs or formatted strings into raw standard numbers (e.g. "2.4 Cr" becomes 24000000, "1,500" becomes 1500).
      Replace missing values with 0.

      {
        "revenue": 0,
        "net_profit": 0,
        "total_debt": 0,
        "cash_flow": 0,
        "bank_credits": 0,
        "expenses": 0
      }

      Document Text: 
      ${textContent ? textContent.substring(0, 30000) : "empty"}
    `;
    const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
    console.log("--- AI RAW RESPONSE ---");
    console.log(response.text);
    
    // Find JSON block
    const match = (response.text || "").match(/\{[\s\S]*\}/);
    if (!match) throw new Error("No JSON in AI response");
    
    let parsed = JSON.parse(match[0]);
    if (parsed.financials) parsed = parsed.financials;

    // Apply strict number normalization to everything
    const safeData = {
      revenue: normalizeNumber(parsed.revenue) || 0,
      netProfit: normalizeNumber(parsed.net_profit || parsed.netProfit) || 0,
      totalDebt: normalizeNumber(parsed.total_debt || parsed.totalDebt) || 0,
      operatingCashFlow: normalizeNumber(parsed.cash_flow || parsed.operatingCashFlow) || 0,
      bankCredits: normalizeNumber(parsed.bank_credits || parsed.bankCredits) || 0,
      expenses: normalizeNumber(parsed.expenses) || 0
    };
    
    console.log("--- NORMALIZED FIN DATA ---", safeData);
    return { financials: safeData };
  } catch (err) {
    console.error(`AI Extraction Error: ${err.message}`);
    return fallbackParse(textContent);
  }
}

const parseDocument = async (filePath, ext) => {
  if (ext === '.csv') return await extractFinancialsWithAI(fs.readFileSync(filePath, 'utf-8'));
  
  if (ext === '.pdf') {
    const data = await pdf(fs.readFileSync(filePath));
    return await extractFinancialsWithAI(data.text);
  }
  
  if (ext === '.xlsx') {
    const workbook = xlsx.readFile(filePath);
    let text = '';
    workbook.SheetNames.forEach(name => {
      text += xlsx.utils.sheet_to_csv(workbook.Sheets[name]) + '\n';
    });
    return await extractFinancialsWithAI(text);
  }
  
  if (ext === '.png' || ext === '.jpg' || ext === '.jpeg') {
    try {
      console.log("[SYSTEM] Running Tesseract OCR on Image...");
      const { data: { text } } = await tesseract.recognize(filePath, 'eng');
      return await extractFinancialsWithAI(text);
    } catch (e) {
      console.error("OCR Failed:", e);
      throw new Error('OCR text recognition failed on image.');
    }
  }

  throw new Error('Unsupported file format');
};

// --- ROUTES ---

// 1. Create Application & Upload Document
router.post('/upload', protect, upload.single('document'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  try {
    let appId = req.body.applicationId;
    let application;
    
    if (!appId || appId === 'new') {
      const companyName = req.body.companyName || 'Unknown Company';
      application = await Application.create({
        user: req.user._id,
        companyName,
        companySlug: slugify(companyName),
        status: 'documents_uploaded'
      });
    } else {
      application = await Application.findById(appId);
    }

    const doc = await Document.create({
      application: application._id,
      fileName: req.file.originalname,
      fileType: path.extname(req.file.originalname).slice(1),
      filePath: req.file.path,
    });

    const ext = path.extname(req.file.originalname).toLowerCase();
    const extractedData = await parseDocument(req.file.path, ext);

    const finData = await FinancialData.findOneAndUpdate(
      { application: application._id },
      { $set: extractedData.financials },
      { upsert: true, new: true }
    );

    application.status = 'analyzing';
    await application.save();

    res.json({ message: 'File processed', applicationId: application._id });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// 1.5 Load Hackathon Demo Data
router.post('/demo/:type', protect, async (req, res) => {
  try {
    const type = req.params.type;
    const validTypes = ['strong', 'medium', 'risky'];
    if (!validTypes.includes(type)) return res.status(400).json({ error: 'Invalid demo type' });
    
    // api.js is in backend/routes/, so we go up two levels to reach the project root.
    const filePath = path.join(__dirname, '..', '..', 'demo-financials', `${type}_company.csv`);
    
    const application = await Application.create({
      user: req.user._id,
      companyName: `${type.charAt(0).toUpperCase() + type.slice(1)} Company (Demo)`,
      status: 'analyzing'
    });

    const doc = await Document.create({
      application: application._id,
      fileName: `${type}_company.csv`,
      fileType: 'csv',
      filePath: filePath,
    });

    // Bypass Multer buffer and just parse the disk file string
    const extractedData = await parseDocument(filePath, '.csv');

    const finData = await FinancialData.findOneAndUpdate(
      { application: application._id },
      { $set: extractedData.financials },
      { upsert: true, new: true }
    );

    res.json({ message: 'Demo processed', applicationId: application._id });
  } catch (error) {
    console.error("Demo Load Error:", error);
    res.status(500).json({ error: 'Demo failed' });
  }
});

// 2. Run Risk Analysis & Credit Decision
router.post('/analysis/run/:applicationId', protect, async (req, res) => {
  try {
    const { applicationId } = req.params;
    const finData = await FinancialData.findOne({ application: applicationId });
    
    if (!finData) return res.status(404).json({ error: 'Financial data not found' });

    // Enforce normalized clean numbers one final time before math
    const revenue = normalizeNumber(finData.revenue);
    const netProfit = normalizeNumber(finData.netProfit);
    const totalDebt = normalizeNumber(finData.totalDebt);
    const operatingCashFlow = normalizeNumber(finData.operatingCashFlow);
    const bankCredits = normalizeNumber(finData.bankCredits);
    
    // Engine Logic: Core Classifications 
    const isMSME = revenue < 20000000; 
    finData.scale = isMSME ? 'MSME' : 'Corporate';

    // 1. Calculate Ratios
    finData.profitMargin = revenue > 0 ? (netProfit / revenue) : 0;
    finData.debtToRevenueRatio = revenue > 0 ? (totalDebt / revenue) : 0;
    const cashFlowRatio = revenue > 0 ? (operatingCashFlow / revenue) : 0;
    
    // Legacy tracking for dashboard compatibility
    finData.cashFlowStability = cashFlowRatio > 0.1 ? 'high' : 'medium';
    await finData.save();

    // 2. Base Score
    let score = 50;
    let riskFlags = [];
    let breakdown = [{ name: 'Base Score', impact: 'neutral', value: '+50' }];

    // 3. Profitability Scoring
    if (finData.profitMargin >= 0.25) { score += 20; breakdown.push({ name: 'Profit Margin Bonus (>25%)', impact: 'positive', value: '+20' }); }
    else if (finData.profitMargin >= 0.15) { score += 15; breakdown.push({ name: 'Profit Margin Bonus (>15%)', impact: 'positive', value: '+15' }); }
    else if (finData.profitMargin >= 0.08) { score += 8; breakdown.push({ name: 'Profit Margin Bonus (>8%)', impact: 'positive', value: '+8' }); }
    else { score += 2; breakdown.push({ name: 'Low Profit Margin', impact: 'neutral', value: '+2' }); riskFlags.push('Low Profit Margins'); }
    
    // 4. Debt Penalty
    if (finData.debtToRevenueRatio <= 0.20) { score += 15; breakdown.push({ name: 'Low Debt Bonus', impact: 'positive', value: '+15' }); }
    else if (finData.debtToRevenueRatio <= 0.40) { score += 8; breakdown.push({ name: 'Manageable Debt Bonus', impact: 'positive', value: '+8' }); }
    else if (finData.debtToRevenueRatio <= 0.60) { score -= 5; breakdown.push({ name: 'Moderate Leverage Penalty', impact: 'negative', value: '-5' }); riskFlags.push('Moderate Leverage'); }
    else { score -= 15; breakdown.push({ name: 'High Leverage Penalty', impact: 'negative', value: '-15' }); riskFlags.push('High Leverage Warning'); }

    // 5. Cash Flow Stability
    if (cashFlowRatio >= 0.20) { score += 10; breakdown.push({ name: 'Strong Cash Flow Bonus', impact: 'positive', value: '+10' }); }
    else if (cashFlowRatio >= 0.10) { score += 5; breakdown.push({ name: 'Stable Cash Flow Bonus', impact: 'positive', value: '+5' }); }
    else { score -= 5; breakdown.push({ name: 'Weak Cash Flow Penalty', impact: 'negative', value: '-5' }); riskFlags.push('Weak Operating Cash Flow'); }

    // 6. MSME Adjustment
    if (isMSME) { score += 5; breakdown.push({ name: 'MSME Scale Adjustment', impact: 'positive', value: '+5' }); }

    // Discrepancy Penalty (Safety check)
    if (revenue > 0 && bankCredits > 0 && Math.abs(revenue - bankCredits) / revenue > 0.35) {
      score -= 15; 
      breakdown.push({ name: 'Revenue Mismatch Penalty', impact: 'negative', value: '-15' }); 
      riskFlags.push('Major Revenue Mismatch vs Bank Statement');
    }

    // 7. Score Clamping [40 - 95]
    score = Math.max(40, Math.min(Math.round(score), 95));
    
    // Hackathon Categorizations
    let riskLevel = 'HIGH RISK';
    if (score >= 85) riskLevel = 'LOW RISK';
    else if (score >= 65) riskLevel = 'MEDIUM RISK';

    let isApproved = score >= 65;
    
    // Dynamic Loan Sizing
    let loanLimit = revenue * 0.2; 

    // Interest Rates
    let finalRate = 14; 
    if (score >= 85) finalRate = 8;
    else if (score >= 65) finalRate = 10;
    else finalRate = 14; 
    
    // Dynamic Interest Rates & Tenure
    const tenure = score > 85 ? 60 : (score > 65 ? 48 : 36);

    const decision = await CreditDecision.findOneAndUpdate(
      { application: applicationId },
      {
        application: applicationId,
        score,
        riskLevel,
        recommendation: {
          approved: isApproved,
          maxLoanLimit: Number(loanLimit.toFixed(2)),
          interestRate: Number(finalRate.toFixed(2)),
          tenureMonths: tenure
        },
        riskFlags
      },
      { upsert: true, new: true }
    );

    await Application.findByIdAndUpdate(applicationId, { status: 'decision_ready' });

    res.json({ success: true, decision, financials: finData, breakdown });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Analysis failed' });
  }
});

// 3. Get Application Dashboard Data
router.get('/application/:applicationId', protect, async (req, res) => {
  try {
    const applicationId = req.params.applicationId;
    const application = await Application.findById(applicationId);
    const financials = await FinancialData.findOne({ application: applicationId });
    const decision = await CreditDecision.findOne({ application: applicationId });
    const documents = await Document.find({ application: applicationId });

    res.json({ application, financials, decision, documents });
  } catch (error) {
    res.status(500).json({ error: 'Fetch failed' });
  }
});

// 4. Get Latest Application for User Flow
router.get('/user/latest-application', protect, async (req, res) => {
  try {
    const application = await Application.findOne({ user: req.user._id }).sort({ createdAt: -1 });
    if (!application) return res.json({ application: null });
    res.json({ application });
  } catch (error) {
    res.status(500).json({ error: 'Fetch failed' });
  }
});

// 6. CAM Report Generator API
router.get('/analysis/cam/:applicationId', protect, async (req, res) => {
  try {
    const applicationId = req.params.applicationId;
    const application = await Application.findById(applicationId);
    const financials = await FinancialData.findOne({ application: applicationId });
    const decisionObj = await CreditDecision.findOne({ application: applicationId });
    
    if (!application || !financials || !decisionObj) return res.status(404).json({ error: 'Data not found' });

    const companyName = application.companyName;
    const decision = decisionObj.recommendation.approved ? 'APPROVED' : 'DECLINED / RESTRICTED';
    const scaleText = financials.scale === 'MSME' ? 'INR' : 'INR';
    
    let anomalies = decisionObj.riskFlags;

    const character = decisionObj.score > 60 ? `${companyName} management has a strong track record of financial discipline.` : `Risk records indicate some friction regarding operations. Recommended standard oversight.`;
    const capacity = financials.operatingCashFlow > financials.totalDebt * 0.2 ? `Operating cash flows of ₹${financials.operatingCashFlow.toLocaleString()} comfortably service debt obligations.` : `Cash position requires careful management relative to debt obligations.`;
    const capital = financials.netProfit > 0 ? `The company is profitable and internally generating growth capital.` : `Capitalization is currently stable but requires future profitability enhancement.`;
    const collateral = decisionObj.recommendation.maxLoanLimit > 0 ? `Standard 120% asset cover mandated against the proposed exposure of ₹${decisionObj.recommendation.maxLoanLimit.toLocaleString()}.` : `Specific collateral considerations to be negotiated.`;
    const conditions = anomalies && anomalies.length > 0 ? `Market conditions are standard, but internal data flags (${anomalies.join(', ')}) warrant standard covenants.` : `Macroeconomic conditions are stable for this sector.`;

    res.json({ camReport: { companyName, decision, character, capacity, capital, collateral, conditions } });
  } catch (error) {
    console.error("CAM Generation Error:", error);
    res.status(500).json({ error: 'CAM Generation failed' });
  }
});

// 7. Get All Applications for Dashboard
router.get('/applications', protect, async (req, res) => {
  try {
    const applications = await Application.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(applications);
  } catch (error) {
    res.status(500).json({ error: 'Fetch failed' });
  }
});

module.exports = router;
