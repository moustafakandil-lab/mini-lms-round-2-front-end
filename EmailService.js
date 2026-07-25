const emailLogs = [];

export function sendEmail(to, subject) {
  emailLogs.push({
    to,
    subject,
    status: "Sent",
  });
}

export function getEmails() {
  return emailLogs;
}