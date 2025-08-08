const mongoose = require('mongoose');

const StockTransactionSchema = new mongoose.Schema({
    transactionId: {
        type: String,
        required: true,
        unique: true,
        default: () => `TXN_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    },
    userId: {
        type: String,
        required: true,
        index: true
    },
    stockSymbol: {
        type: String,
        required: true,
        uppercase: true
    },
    stockName: {
        type: String,
        required: true
    },
    
    // Buy Transaction Details
    buyPrice: {
        type: Number,
        required: true,
        min: 0
    },
    quantity: {
        type: Number,
        required: true,
        min: 1
    },
    buyDate: {
        type: Date,
        required: true,
        default: Date.now
    },
    buyOrderType: {
        type: String,
        enum: ['Market', 'Limit'],
        required: true
    },
    totalBuyCost: {
        type: Number,
        required: true,
        min: 0
    },
    
    // Sell Transaction Details (null until sold)
    sellPrice: {
        type: Number,
        default: null,
        min: 0
    },
    sellDate: {
        type: Date,
        default: null
    },
    sellOrderType: {
        type: String,
        enum: ['Market', 'Limit'],
        default: null
    },
    totalSellAmount: {
        type: Number,
        default: null,
        min: 0
    },
    
    // Transaction Status
    status: {
        type: String,
        enum: ['HOLDING', 'SOLD'],
        default: 'HOLDING'
    },
    
    // Profit/Loss (calculated when sold)
    profitLoss: {
        type: Number,
        default: null
    },
    profitLossPercentage: {
        type: Number,
        default: null
    },
    
    // Metadata
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true,
    collection: 'stock_transactions'
});

// Index for faster queries
StockTransactionSchema.index({ userId: 1, status: 1 });
StockTransactionSchema.index({ userId: 1, stockSymbol: 1 });
StockTransactionSchema.index({ createdAt: -1 });

// Pre-save middleware to update totalBuyCost and totalSellAmount
StockTransactionSchema.pre('save', function(next) {
    // Calculate total buy cost
    this.totalBuyCost = this.buyPrice * this.quantity;
    
    // Calculate sell amounts if selling
    if (this.sellPrice && this.sellPrice > 0) {
        this.totalSellAmount = this.sellPrice * this.quantity;
        this.profitLoss = this.totalSellAmount - this.totalBuyCost;
        this.profitLossPercentage = ((this.profitLoss / this.totalBuyCost) * 100);
        this.status = 'SOLD';
    }
    
    this.updatedAt = Date.now();
    next();
});

// Instance method to sell stock
StockTransactionSchema.methods.sellStock = function(sellPrice, sellOrderType = 'Market') {
    this.sellPrice = sellPrice;
    this.sellDate = new Date();
    this.sellOrderType = sellOrderType;
    this.totalSellAmount = sellPrice * this.quantity;
    this.profitLoss = this.totalSellAmount - this.totalBuyCost;
    this.profitLossPercentage = ((this.profitLoss / this.totalBuyCost) * 100);
    this.status = 'SOLD';
    this.updatedAt = new Date();
    
    return this.save();
};

// Static method to get user's holdings (stocks not yet sold)
StockTransactionSchema.statics.getUserHoldings = function(userId) {
    return this.find({ 
        userId: userId, 
        status: 'HOLDING' 
    }).sort({ createdAt: -1 });
};

// Static method to get user's sold stocks
StockTransactionSchema.statics.getUserSoldStocks = function(userId) {
    return this.find({ 
        userId: userId, 
        status: 'SOLD' 
    }).sort({ sellDate: -1 });
};

// Static method to get user's total portfolio value
StockTransactionSchema.statics.getPortfolioSummary = async function(userId) {
    const holdings = await this.aggregate([
        {
            $match:{
                userId:userId,
                status:'HOLDING'
            }
        },{
            $group:{
                _id:'$userId',
                totalInvested:{
                    $sum:{$multiply:['$price','$quantity']}
                },
                totalQuantity:{$sum:'$quantity'},
                stocks:{$push:'$$ROOT'}
            }
        }
    ])

    if(holdings.length ===0)return{
        totalInvested:0,
        currentValue:0,
        profitLoss:0,
        profitLossPercentage:0,
        holdings:[],
    }
    const currentPrices = {};
    const currentValue = holdings[0].stocks.reduce((acc,tx)=>{
        const ltp = tx.ltp || tx.price;
        return acc+(ltp*tx.quantity);
    },0)
    //const holdings = await this.find({ userId: userId, status: 'HOLDING' });
    const profitLoss = currentValue - holdings[0].totalInvested;
    const profitLossPercentage = (profitLoss/holdings[0].totalInvested)*100;
    
    return {
        totalInvested:holdings[0].totalInvested,
        currentValue,
        profitLoss,
        profitLossPercentage,
        holdings:holdings[0].stocks
    };
};

// Static method to create a buy transaction
StockTransactionSchema.statics.createBuyTransaction = function(transactionData) {
    const transaction = new this({
        userId: transactionData.userId,
        stockSymbol: transactionData.stockSymbol,
        stockName: transactionData.stockName,
        buyPrice: transactionData.price,
        quantity: transactionData.quantity,
        buyOrderType: transactionData.orderType || 'Market',
        buyDate: new Date()
    });
    
    return transaction.save();
};

const StockTransaction = mongoose.model('StockTransaction', StockTransactionSchema);

module.exports = StockTransaction;