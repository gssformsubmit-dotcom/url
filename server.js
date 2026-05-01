const express = require('express');
const mongoose = require('mongoose');
const shortid = require('shortid');
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

mongoose.connect('mongodb://localhost/urlShortener', {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

const urlSchema = new mongoose.Schema({
  full: { type: String, required: true },
  short: { type: String, required: true, default: shortid.generate },
  clicks: { type: Number, required: true, default: 0 }
});

const Url = mongoose.model('Url', urlSchema);

app.post('/shortUrl', async (req, res) => {
  const { fullUrl } = req.body;
  
  if (!fullUrl) {
    return res.status(400).json({ error: 'enter full url here' });
  }

  try {
    const shortCode = shortid.generate();
    const newUrl = await Url.create({ full: fullUrl, short: shortCode });
    
    res.json({
      full: newUrl.full,
      short: newUrl.short,
      clicks: newUrl.clicks
    });
  } catch (err) {
    res.status(500).json({ error: 'Error in creating a short url' });
  }
});

app.get('/:shortId', async (req, res) => {
  const { shortId } = req.params;
  
  try {
    const url = await Url.findOne({ short: shortId });
    
    if (!url) {
      return res.status(404).json({ error: 'Short URL not found' });
    }
    
    url.clicks += 1;
    await url.save();
    
    res.redirect(url.full);
  } catch (err) {
    res.status(500).json({ error: 'Error redirecting' });
  }
});
app.patch('/:shortId', async (req, res) => {
  const { shortId } = req.params;
  const { fullUrl, clicks } = req.body;
  
  try {
    const url = await Url.findOne({ short: shortId });
    
    if (!url) {
      return res.status(404).json({ error: 'Short URL not found' });
    }
    
    if (fullUrl) url.full = fullUrl;
    if (clicks !== undefined) url.clicks = clicks;
    
    await url.save();
    
    res.json({
      full: url.full,
      short: url.short,
      clicks: url.clicks
    });
  } catch (err) {
    res.status(500).json({ error: 'Error updating URL' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
