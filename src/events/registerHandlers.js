const eventBus = require('./eventBus');
const { sendReminderNotification } = require('../services/notificationService');
const { sendTaskCompletedWebhook } = require('../services/webhookService');

let handlersRegistered = false;

const registerEventHandlers = () => {
  if (handlersRegistered) {
    return;
  }

  handlersRegistered = true;

  eventBus.on('task.reminder', ({ task }) => {
    sendReminderNotification(task).catch((error) => {
      console.error('Reminder notification failed:', error.message);
    });
  });

  eventBus.on('task.completed', ({ task }) => {
    sendTaskCompletedWebhook(task).catch((error) => {
      console.error('Analytics webhook failed:', error.message);
    });
  });
};

module.exports = {
  registerEventHandlers,
};
