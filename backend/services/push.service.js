/**
 * Mock Push Notification Service (FCM/WebPush).
 * Simulates real-time push deliveries to students' device tokens.
 */
async function sendPushNotification({ studentId, title, message }) {
  // Simulate push network latency
  await new Promise((resolve) => setTimeout(resolve, 400));

  console.log(`Push Service: Push notification pushed to student [${studentId}] | ${title}: "${message.substring(0, 30)}..."`);
  return { success: true, multicastId: `fcm_${Math.random().toString(36).substring(7)}` };
}

module.exports = {
  sendPushNotification,
};
