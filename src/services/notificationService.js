const fs = require('fs/promises');
const path = require('path');

const LOG_FILE_PATH = path.join(process.cwd(), 'logs', 'notifications.log');

const appendNotificationLog = async (line) => {
  const logDir = path.dirname(LOG_FILE_PATH);
  await fs.mkdir(logDir, { recursive: true });
  await fs.appendFile(LOG_FILE_PATH, `${line}\n`, 'utf8');
};

const postJson = async (url, payload) => {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Webhook responded with status ${response.status}`);
  }
};

const sendReminderNotification = async (task) => {
  const payload = {
    event: 'task_due_soon',
    taskId: String(task._id),
    title: task.title,
    dueDate: task.dueDate,
    userId: task.userId,
    triggeredAt: new Date().toISOString(),
  };

  const logLine = `${new Date().toISOString()} [REMINDER] ${JSON.stringify(payload)}`;
  console.log(logLine);
  await appendNotificationLog(logLine);

  if (!process.env.REMINDER_WEBHOOK_URL) {
    return;
  }

  try {
    await postJson(process.env.REMINDER_WEBHOOK_URL, payload);
  } catch (error) {
    const errorLine = `${new Date().toISOString()} [REMINDER_WEBHOOK_FAILED] ${error.message}`;
    console.error(errorLine);
    await appendNotificationLog(errorLine);
  }
};

module.exports = {
  sendReminderNotification,
  appendNotificationLog,
};
