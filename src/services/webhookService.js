const { appendNotificationLog } = require('./notificationService');

const sleep = (ms) => new Promise((resolve) => {
  setTimeout(resolve, ms);
});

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

const sendTaskCompletedWebhook = async (task) => {
  const payload = {
    taskId: String(task._id),
    title: task.title,
    completionDate: task.completedAt || new Date().toISOString(),
    userId: task.userId,
  };

  if (!process.env.ANALYTICS_WEBHOOK_URL) {
    const logLine = `${new Date().toISOString()} [ANALYTICS_WEBHOOK_SKIPPED] ANALYTICS_WEBHOOK_URL missing`;
    console.log(logLine);
    await appendNotificationLog(logLine);
    return;
  }

  const maxRetries = 3;
  const baseDelayMs = 1000;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      await postJson(process.env.ANALYTICS_WEBHOOK_URL, payload);
      const successLine = `${new Date().toISOString()} [ANALYTICS_WEBHOOK_SUCCESS] attempt=${attempt + 1} payload=${JSON.stringify(payload)}`;
      console.log(successLine);
      await appendNotificationLog(successLine);
      return;
    } catch (error) {
      if (attempt === maxRetries) {
        const failedLine = `${new Date().toISOString()} [ANALYTICS_WEBHOOK_FAILED] attempts=${attempt + 1} error=${error.message}`;
        console.error(failedLine);
        await appendNotificationLog(failedLine);
        return;
      }

      const delayMs = baseDelayMs * (2 ** attempt);
      const retryLine = `${new Date().toISOString()} [ANALYTICS_WEBHOOK_RETRY] attempt=${attempt + 1} nextDelayMs=${delayMs} error=${error.message}`;
      console.warn(retryLine);
      await appendNotificationLog(retryLine);
      await sleep(delayMs);
    }
  }
};

module.exports = {
  sendTaskCompletedWebhook,
};
