// routes/transactions.js

const express = require('express');
const router = express.Router();
const StockTransaction = require('../models/order'); // Adjust path as needed

// POST /api/transactions/buy - Create a new buy transaction
router.post('/buy', async (req, res) => {
    try {
        const { userId, stockSymbol, stockName, price, quantity, orderType } = req.body;

        // Validate required fields
        if (!userId || !stockSymbol || !stockName || !price || !quantity) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields'
            });
        }

        // Create new buy transaction
        const transaction = await StockTransaction.createBuyTransaction({
            userId,
            stockSymbol: stockSymbol.toUpperCase(),
            stockName,
            price: parseFloat(price),
            quantity: parseInt(quantity),
            orderType: orderType || 'Market'
        });

        res.status(201).json({
            success: true,
            message: 'Buy transaction created successfully',
            data: transaction
        });

    } catch (error) {
        console.error('Error creating buy transaction:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create buy transaction',
            error: error.message
        });
    }
});

// PUT /api/transactions/sell/:transactionId - Update transaction when selling
router.put('/sell/:transactionId', async (req, res) => {
    try {
        const { transactionId } = req.params;
        const { sellPrice, sellOrderType } = req.body;

        if (!sellPrice) {
            return res.status(400).json({
                success: false,
                message: 'Sell price is required'
            });
        }

        // Find the transaction
        const transaction = await StockTransaction.findOne({
            transactionId: transactionId,
            status: 'HOLDING'
        });

        if (!transaction) {
            return res.status(404).json({
                success: false,
                message: 'Transaction not found or already sold'
            });
        }

        // Update transaction with sell details
        await transaction.sellStock(parseFloat(sellPrice), sellOrderType);

        res.json({
            success: true,
            message: 'Stock sold successfully',
            data: transaction
        });

    } catch (error) {
        console.error('Error selling stock:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to sell stock',
            error: error.message
        });
    }
});

// GET /api/transactions/holdings/:userId - Get user's current holdings
router.get('/holdings/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        
        const holdings = await StockTransaction.getUserHoldings(userId);
        
        res.json({
            success: true,
            data: holdings,
            count: holdings.length
        });

    } catch (error) {
        console.error('Error fetching holdings:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch holdings',
            error: error.message
        });
    }
});

// GET /api/transactions/sold/:userId - Get user's sold stocks
router.get('/sold/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        
        const soldStocks = await StockTransaction.getUserSoldStocks(userId);
        
        res.json({
            success: true,
            data: soldStocks,
            count: soldStocks.length
        });

    } catch (error) {
        console.error('Error fetching sold stocks:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch sold stocks',
            error: error.message
        });
    }
});

// GET /api/transactions/portfolio/:userId - Get complete portfolio summary
router.get('/portfolio/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        
        const portfolio = await StockTransaction.getPortfolioSummary(userId);
        
        res.json({
            success: true,
            data: portfolio
        });

    } catch (error) {
        console.error('Error fetching portfolio:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch portfolio',
            error: error.message
        });
    }
});

// GET /api/transactions/history/:userId - Get all transactions for a user
router.get('/history/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const { page = 1, limit = 50, status } = req.query;
        
        const query = { userId };
        if (status) {
            query.status = status.toUpperCase();
        }
        
        const skip = (page - 1) * limit;
        
        const transactions = await StockTransaction.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));
            
        const total = await StockTransaction.countDocuments(query);
        
        res.json({
            success: true,
            data: transactions,
            pagination: {
                current: parseInt(page),
                total: Math.ceil(total / limit),
                count: transactions.length,
                totalRecords: total
            }
        });

    } catch (error) {
        console.error('Error fetching transaction history:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch transaction history',
            error: error.message
        });
    }
});

// GET /api/transactions/stock/:userId/:stockSymbol - Get all transactions for a specific stock
router.get('/stock/:userId/:stockSymbol', async (req, res) => {
    try {
        const { userId, stockSymbol } = req.params;
        
        const transactions = await StockTransaction.find({
            userId,
            stockSymbol: stockSymbol.toUpperCase()
        }).sort({ createdAt: -1 });
        
        res.json({
            success: true,
            data: transactions,
            count: transactions.length
        });

    } catch (error) {
        console.error('Error fetching stock transactions:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch stock transactions',
            error: error.message
        });
    }
});

// DELETE /api/transactions/:transactionId - Delete a transaction (only if status is HOLDING)
router.delete('/:transactionId', async (req, res) => {
    try {
        const { transactionId } = req.params;
        
        const transaction = await StockTransaction.findOne({
            transactionId,
            status: 'HOLDING'
        });
        
        if (!transaction) {
            return res.status(404).json({
                success: false,
                message: 'Transaction not found or cannot be deleted'
            });
        }
        
        await StockTransaction.deleteOne({ transactionId });
        
        res.json({
            success: true,
            message: 'Transaction deleted successfully'
        });

    } catch (error) {
        console.error('Error deleting transaction:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete transaction',
            error: error.message
        });
    }
});

module.exports = router;