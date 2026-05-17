const express = require('express');
const cors = require('cors');
const path = require('path');
const mouRoutes = require('./routes/mou');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use('/api/mou', mouRoutes);

app.get('/health', (req, res) => res.json({ status: 'OK', message: 'Xyzon MOU Server Running' }));

app.listen(PORT, () => {
  console.log(`🚀 Xyzon MOU Server running on port ${PORT}`);
});
