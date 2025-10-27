// Express server with Mongoose models for Donor and Receiver
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO = process.env.MONGO_URI || 'mongodb://localhost:27017/blood_donor_db';

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '..', 'frontend')));

mongoose.connect(MONGO, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(()=> console.log('Connected to MongoDB'))
  .catch(err=> console.error('MongoDB connection error:', err));

// Models (age added)
const donorSchema = new mongoose.Schema({
  name: String,
  age: Number,
  phone: String,
  bloodGroup: String,
  city: String,
  lat: Number,
  lng: Number,
  notes: String,
  createdAt: { type: Date, default: Date.now }
});
const receiverSchema = new mongoose.Schema({
  name: String,
  age: Number,
  phone: String,
  bloodGroup: String,
  city: String,
  lat: Number,
  lng: Number,
  notes: String,
  createdAt: { type: Date, default: Date.now }
});

const Donor = mongoose.model('Donor', donorSchema);
const Receiver = mongoose.model('Receiver', receiverSchema);

// API routes
const api = express.Router();

// donors
api.get('/donors', async (req, res) => {
  const items = await Donor.find().sort({createdAt:-1});
  res.json(items);
});
api.post('/donors', async (req, res) => {
  const body = req.body || {};
  if(typeof body.age === 'number' && body.age < 18){
    return res.status(400).json({ error: 'Donor must be 18 years or older.' });
  }
  const d = new Donor(body);
  await d.save();
  res.json(d);
});

api.put('/donors/:id', async (req, res) => {
  const body = req.body || {};
  if(typeof body.age === 'number' && body.age < 18){
    return res.status(400).json({ error: 'Donor must be 18 years or older.' });
  }
  const d = await Donor.findByIdAndUpdate(req.params.id, body, { new:true });
  res.json(d);
});
api.delete('/donors/:id', async (req, res) => {
  await Donor.findByIdAndDelete(req.params.id);
  res.json({ success:true });
});

// receivers
api.get('/receivers', async (req, res) => {
  const items = await Receiver.find().sort({createdAt:-1});
  res.json(items);
});
api.post('/receivers', async (req, res) => {
  const d = new Receiver(req.body);
  await d.save();
  res.json(d);
});
api.put('/receivers/:id', async (req, res) => {
  const d = await Receiver.findByIdAndUpdate(req.params.id, req.body, { new:true });
  res.json(d);
});
api.delete('/receivers/:id', async (req, res) => {
  await Receiver.findByIdAndDelete(req.params.id);
  res.json({ success:true });
});

// reviews (simple in-memory for demo)
let reviews = [];
api.get('/reviews', (req, res) => res.json(reviews));
api.post('/reviews', (req, res) => {
  const r = { id: Date.now(), ...req.body, createdAt: new Date() };
  reviews.unshift(r);
  res.json(r);
});

app.use('/api', api);

// Catch-all to serve frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

app.listen(PORT, ()=> console.log('Server started on port', PORT));
