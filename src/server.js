require('dotenv').config();
const app = require('./app');
const { connectPostgres } = require('./config/postgres');
const { connectMongo } = require('./config/mongo');
const { registerEventHandlers } = require('./events/registerHandlers');
const { initializeReminderScheduler } = require('./services/reminderScheduler');

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  await connectPostgres();
  await connectMongo();

  registerEventHandlers();
  await initializeReminderScheduler();

  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer().catch((error) => {
  console.error('Server startup failed:', error.message);
  process.exit(1);
});
