const { ObjectId } = require('mongodb');
const Task = require('../models/Task');
const eventBus = require('../events/eventBus');

const scheduledReminders = new Map();

const getLeadTimeMs = () => {
  const minutes = Number(process.env.REMINDER_LEAD_MINUTES || 60);

  if (Number.isNaN(minutes) || minutes < 0) {
    return 60 * 60 * 1000;
  }

  return minutes * 60 * 1000;
};

const cancelReminder = (taskId) => {
  const key = String(taskId);
  const existing = scheduledReminders.get(key);

  if (existing) {
    clearTimeout(existing.timeoutId);
    scheduledReminders.delete(key);
  }
};

const triggerReminder = async (taskId) => {
  const task = await Task.collection().findOne({ _id: new ObjectId(taskId) });

  if (!task || task.status === 'completed' || !task.dueDate) {
    return;
  }

  const dueDate = new Date(task.dueDate);
  const leadTimeMs = getLeadTimeMs();
  const reminderAt = dueDate.getTime() - leadTimeMs;

  if (Date.now() < reminderAt) {
    scheduleReminder(task);
    return;
  }

  eventBus.emit('task.reminder', { task });
};

const scheduleReminder = (task) => {
  const taskId = String(task._id);
  cancelReminder(taskId);

  if (!task.dueDate || task.status === 'completed') {
    return;
  }

  const dueDate = new Date(task.dueDate);
  if (Number.isNaN(dueDate.getTime())) {
    return;
  }

  const leadTimeMs = getLeadTimeMs();
  const triggerAt = dueDate.getTime() - leadTimeMs;
  const delayMs = triggerAt - Date.now();

  if (dueDate.getTime() <= Date.now()) {
    return;
  }

  if (delayMs <= 0) {
    const timeoutId = setTimeout(() => {
      scheduledReminders.delete(taskId);
      triggerReminder(taskId).catch((error) => {
        console.error('Reminder processing failed:', error.message);
      });
    }, 0);

    scheduledReminders.set(taskId, { timeoutId, triggerAt: Date.now() });
    return;
  }

  const timeoutId = setTimeout(() => {
    scheduledReminders.delete(taskId);
    triggerReminder(taskId).catch((error) => {
      console.error('Reminder processing failed:', error.message);
    });
  }, delayMs);

  scheduledReminders.set(taskId, { timeoutId, triggerAt });
};

const initializeReminderScheduler = async () => {
  const pendingTasks = await Task.collection().find({
    status: 'pending',
    dueDate: { $exists: true, $ne: null },
  }).toArray();

  pendingTasks.forEach((task) => {
    scheduleReminder(task);
  });

  console.log(`Reminder scheduler initialized for ${pendingTasks.length} task(s).`);
};

module.exports = {
  scheduleReminder,
  cancelReminder,
  initializeReminderScheduler,
};
