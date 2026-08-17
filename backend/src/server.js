const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const env = require('./config/env.js');
const { errorHandler, notFound } = require('./middleware/errorHandler.js');

// Route modules
const authRoutes = require('./modules/auth/auth.routes.js');
const rfqRoutes = require('./modules/rfq/rfq.routes.js');
const supplierRoutes = require('./modules/suppliers/supplier.routes.js');
const quoteRoutes = require('./modules/quotes/quote.routes.js');
const orderRoutes = require('./modules/orders/order.routes.js');
const categoryRoutes = require('./modules/categories/category.routes.js');
const paymentRoutes = require('./modules/payments/payment.routes.js');
const shipmentRoutes = require('./modules/shipments/shipment.routes.js');
const reviewRoutes = require('./modules/reviews/review.routes.js');
const messageRoutes = require('./modules/messages/message.routes.js');
const dashboardRoutes = require('./modules/dashboard/dashboard.routes.js');
const notificationRoutes = require('./modules/notifications/notification.routes.js');
const inspectionRoutes = require('./modules/inspections/inspection.routes.js');
const disputeRoutes = require('./modules/disputes/dispute.routes.js');

const app = express();

// Global middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

if (env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Health check route
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: env.NODE_ENV
  });
});

// Mount all route modules
app.use('/api/auth', authRoutes);
app.use('/api/rfq', rfqRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/quotes', quoteRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/shipments', shipmentRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/inspections', inspectionRoutes);
app.use('/api/disputes', disputeRoutes);

// 404 handler
app.use(notFound);

// Global error handler
app.use(errorHandler);

// Start server
const PORT = env.PORT || 3000;
const server = app.listen(PORT, () => {
  console.log(`Server running in ${env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

process.on('unhandledRejection', (err) => {
  console.error('UNHANDLED REJECTION! Shutting down...');
  console.error(err.name, err.message);
  server.close(() => { process.exit(1); });
});

process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION! Shutting down...');
  console.error(err.name, err.message);
  process.exit(1);
});

module.exports = app;
