const express = require('express');
const cors = require('cors');
const yahooFinance = require('yahoo-finance2').default;
const nodemailer = require('nodemailer');
const connectDb = require('./dbconnect');
const userRoutes = require('./routes/user');
const transactionRoute = require('./routes/order');
const app = express();
app.use(cors({
  origin:'*',
  methods:['GET','POST','PUT','DELETE'],
  allowedHeaders:['Content-Type','Authorization']
}));
app.use(express.json());
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// order routes
app.use('/api/transactions',transactionRoute)

let transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'meetpatel692020@gmail.com',
    pass: 'sjcrtznfwfpykhej'
  },
});

function generateOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}
function generateUserId() {
  const timestamp = Date.now().toString();
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `KUB${timestamp.slice(-6)}${random}`
}
app.post('/send-otp', async (req, res) => {
  const { email, name } = req.body;
  const otp = generateOtp();

  try {
    await transporter.sendMail({
      from: 'Kuberx Finance LTD <meetpatel692020@gmail.com>',
      to: email,
      subject: `OTP verification - Kuberx finance PVT LTD`,
      text: `Dear ${name},\n\nYour OTP is ${otp}. This otp is valid for next 5 minutes.`
    });
    res.json({ success: true, otp });
  } catch (error) {
    console.log('Email send error', error);
    res.status(500).json({ success: false, message: 'Failed to send email' });
  }
});

app.post('/send-userID', async (req, res) => {
  const { userId, email, name } = req.body;
  try {
    await transporter.sendMail({
      from: 'Kuberx Financial LTD <meetpatel692020@gmail.com>',
      to: email,
      subject: `Your user ID - kuberx finance PVT LTD`,
      text: `Dear ${name},\n\nYour User ID is ${userId}. This is your user id. You have to login with this.\nNote: Please keep this safe.`
    });
    res.json({ success: true, message: 'User ID sent successfully' });
  } catch (error) {
    console.log('Email send error', error);
    res.status(500).json({ success: false, message: 'Failed to send email' });
  }
});
app.post('/generate-userid', async (req, res) => {
  try {
    console.log('Generating user ID....');
    const userId = generateUserId();
    console.log('Generated user ID....',userId);
    res.status(200).json({
      success: true,
      userId: userId,
      message: 'User Id generated successfully'
    });
  } catch (error) {
    console.error('Error generating User ID:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate User ID',
      error: error.message
    });
  }
});
async function getStockData(symbol) {
  try {
    const quote = await yahooFinance.quote(symbol);
    return {
      name: quote.longName || symbol,
      current_price: quote.regularMarketPrice || 0,
      previous_close: quote.regularMarketPreviousClose || 0,
      change_percent: quote.regularMarketChangePercent || 0,
      sector: quote.sector || 'N/A',
      market_cap: quote.marketCap || 'N/A',
    };
  } catch (error) {
    console.error(`error fetching data for ${symbol}:`, error);
    return { name: symbol, current_price: 0, change_percent: 0, sector: 'N/A', market_cap: 'N/A' };
  }
}

app.get('/stocks', async (req, res) => {
  const symbols = ['INFY.NS', 'RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'ICICIBANK.NS'];
  const stockData = {};
  for (const symbol of symbols) {
    stockData[symbol] = await getStockData(symbol);
  }
  res.json(stockData);
});

app.get('/search', async (req, res) => {
  const { query } = req.query;
  if (!query || query.length < 2) {
    return res.json({ results: [] });
  }

  try {
    let results = [];
    const searchQueries = [query, `${query}.NS`, `${query}.BO`];

    const searchResults = await yahooFinance.search(query, {
      quotesCount: 15,
      newsCount: 0,
    });

    if (searchResults.quotes && searchResults.quotes.length > 0) {
      const filteredResults = searchResults.quotes
        .filter(quote => {
          return (
            quote.symbol?.includes('.NS') ||
            quote.symbol?.includes('.BO') ||
            quote.exchange === 'NSI' ||
            quote.exchange === 'BSE' ||
            (!quote.symbol?.includes('.') && quote.region === 'IN')
          );
        })
        .map(quote => ({
          symbol: quote.symbol.includes('.') ? quote.symbol : `${quote.symbol}.NS`,
          name: quote.longname || quote.shortname || quote.symbol,
          exchange: quote.exchange || 'NSE',
          type: quote.quoteType || 'EQUITY'
        }));

      results.push(...filteredResults);
    }

    for (const searchQuery of searchQueries) {
      if (!results.find(r => r.symbol === searchQuery)) {
        try {
          const quote = await yahooFinance.quote(searchQuery);
          if (quote && quote.regularMarketPrice !== undefined) {
            results.push({
              symbol: searchQuery,
              name: quote.longName || quote.shortName || searchQuery,
              exchange: quote.fullExchangeName || 'NSE',
              type: 'EQUITY'
            });
          }
        } catch (e) {
          // Ignore failed quote fetch
        }
      }
    }

    const uniqueResults = results.filter(
      (result, index, self) =>
        index === self.findIndex(r => r.symbol === result.symbol)
    ).slice(0, 10);

    res.json({ results: uniqueResults });

  } catch (error) {
    console.error('search error:', error);
    res.status(500).json({ error: 'search failed', results: [] });
  }
});

app.get('/indices', async (req, res) => {
  const indexSymbol = {
    "Nifty 50": "^NSEI",
    "Bank Nifty": "^NSEBANK",
    "Nifty IT": "^CNXIT",
    "Nifty Pharma": "^CNXPHARMA",
    "Sensex": "^BSESN",
  };

  const indexData = {};
  for (const [name, symbol] of Object.entries(indexSymbol)) {
    try {
      const data = await yahooFinance.quote(symbol);
      const change = data.regularMarketPrice - data.regularMarketPreviousClose;
      const percentage = data.regularMarketChangePercent || (change / data.regularMarketPreviousClose) * 100;

      indexData[name] = {
        name,
        current_price: data.regularMarketPrice,
        previous_close: data.regularMarketPreviousClose,
        change: change,
        percentage: percentage,
        isPositive: change >= 0,
      };
    } catch (error) {
      console.error(`Error fetching data for ${name}:`, error);
      indexData[name] = {
        name,
        current_price: 0,
        previous_close: 0,
        change: 0,
        percentage: 0,
        isPositive: false,
      };
    }
  }
  res.json(indexData);
});
app.use('/api/users',userRoutes);
app.get('/stock/:symbol', async (req, res) => {
  const { symbol } = req.params;
  const stockData = await getStockData(symbol);
  res.json(stockData);
});

// ✅ Test endpoint to check server connectivity
app.get('/test', (req, res) => {
  console.log('🧪 Test endpoint hit');
  res.json({
    success: true,
    message: 'Server is working!',
    timestamp: new Date().toISOString()
  });
});

// ✅ Wrap DB connection and server startup in async IIFE
(async () => {
  try {
    await connectDb();
    const PORT = 5000;
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 Server is running on http://0.0.0.0:${PORT}`);
      console.log(`🌐 Access from network: http://192.168.0.115:${PORT}`);
      console.log(`📱 React Native should use: http://192.168.0.115:${PORT}`);
    });
  } catch (err) {
    console.error('❌ Failed to connect to MongoDB or start server:', err);
    process.exit(1);
  }
})();