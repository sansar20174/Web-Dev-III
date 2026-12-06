require("dotenv").config();

const { verifyEmailConnection } = require("./services/emailService");

verifyEmailConnection().then((result) => {
  console.log(result.success ? result.message : `SMTP connection failed: ${result.message}`);
  process.exit(result.success ? 0 : 1);
});
