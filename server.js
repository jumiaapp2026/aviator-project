const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors()); // Allow requests from your frontend
app.use(express.json());

// Log every incoming request for easy tracking in Render logs
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Health check route (useful to verify the server is live on Render)
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Lipwa STK Push backend is running' });
});

// Initiate STK Push
app.post('/api/stk-push', async (req, res) => {
  const { phone_number, amount, name, email } = req.body;
  const cleanPhone = String(phone_number || '').trim();
  const numericAmount = Number(amount);

  console.log('--- New Top-Up Request ---');
  console.log('Phone:', cleanPhone, '| Amount (KES):', numericAmount);

  // Basic validation matching your form rules
  if (!/^(?:0(?:7|1)\d{8}|254(?:7|1)\d{8})$/.test(cleanPhone)) {
    console.warn('Validation failed: Invalid Kenyan mobile number ->', cleanPhone);
    return res.status(400).json({ error: 'Enter a valid Kenyan mobile number (07XX... or 2547XX...).' });
  }

  if (!Number.isFinite(numericAmount) || numericAmount < 200 || numericAmount > 100000) {
    console.warn('Validation failed: Amount out of range ->', numericAmount);
    return res.status(400).json({ error: 'Amount must be between 200 and 100,000 KES.' });
  }

  const apiKey = process.env.LIPWA_API_KEY;
  const channelId = process.env.LIPWA_CHANNEL_ID;
  const callbackUrl = process.env.LIPWA_CALLBACK_URL;

  if (!apiKey || !channelId || !callbackUrl) {
    console.error('Configuration error: Missing LIPWA_API_KEY, LIPWA_CHANNEL_ID, or LIPWA_CALLBACK_URL env vars.');
    return res.status(500).json({ error: 'Server payment configuration is incomplete.' });
  }

  try {
    console.log('Sending STK push request to Lipwa API...');
    const options = {
      method: 'POST',
      url: 'https://pay.lipwa.app/api/payments',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      data: {
        phone_number: cleanPhone,
        amount: numericAmount,
        channel_id: channelId,
        callback_url: callbackUrl,
        api_ref: {
          name: name || 'Wallet User',
          email: email || 'user@example.com',
        },
      },
      timeout: 15000,
    };

    const response = await axios(options);
    console.log('Lipwa STK Push initiated successfully:', JSON.stringify(response.data));

    return res.status(200).json({
      success: true,
      message: 'STK push sent. Check your phone to enter your M-Pesa PIN.',
      data: response.data,
    });
  } catch (err) {
    const status = err.response?.status || 502;
    const errorData = err.response?.data || err.message;
    console.error(`Lipwa STK Push FAILED (HTTP ${status}):`, JSON.stringify(errorData));

    return res.status(status).json({
      success: false,
      error: err.response?.data?.message || 'Failed to initiate STK push.',
    });
  }
});

// Callback endpoint to receive payment results from Lipwa
app.post('/api/lipwa-callback', (req, res) => {
  console.log('--- Lipwa Payment Callback Received ---');
  console.log(JSON.stringify(req.body, null, 2));

  // TODO: Verify the payment status and credit the user's wallet in your database here.

  return res.status(200).json({ received: true });
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
