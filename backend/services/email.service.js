/**
 * Mock Email Service with retry validation.
 * Simulates SMTP dispatch with random failures (15% rate) to demonstrate queue reliability.
 */
async function sendEmail({ to, subject, body }) {
  // Simulate network latency
  await new Promise((resolve) => setTimeout(resolve, 800));

  // 15% random failure rate
  const shouldFail = Math.random() < 0.15;
  if (shouldFail) {
    throw new Error(`SMTP connection timed out while sending email to ${to}`);
  }

  console.log(`Email Service: Email sent successfully to [${to}] | Subject: ${subject}`);
  return { success: true, messageId: `msg_${Math.random().toString(36).substring(7)}` };
}

module.exports = {
  sendEmail,
};
