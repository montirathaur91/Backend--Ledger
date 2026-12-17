
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        type: "OAuth2",
        user: process.env.EMAIL_USER,
        clientId: process.env.CLIENT_ID,
        clientSecret: process.env.CLIENT_SECRET,
        refreshToken: process.env.REFRESH_TOKEN,
    },
});

transporter.verify((error) => {
    if (error) {
        console.error("Email server error:", error);
    } else {
        console.log("Email server is ready to send messages");
    }
});

async function sendEmail(to, subject, text, html) {
    try {
        const info = await transporter.sendMail({
            from: `"Backend Ledger" <${process.env.EMAIL_USER}>`,
            to,
            subject,
            text,
            html,
        });

        console.log("Email sent:", info.messageId);
        return true;

    } catch (error) {
        console.error("Email sending failed:", error.message);
        return false;
    }
}

// Centralized notification function
async function sendActivityEmail(userEmail, name, eventType, details = {}) {

    let subject = "";
    let message = "";

    switch (eventType) {

        case "USER_REGISTERED":
            subject = "Welcome to Backend Ledger!";
            message = "Your registration was successful.";
            break;

        case "USER_LOGIN":
            subject = "New Login Alert - Backend Ledger";
            message = "A new login to your Backend Ledger account was successful.";
            break;

        case "ACCOUNT_CREATED":
            subject = "Account Created Successfully";
            message = `Your account ${details.accountId} has been created successfully.`;
            break;

        case "ACCOUNT_UPDATED":
            subject = "Account Updated Successfully";
            message = "Your account details have been updated successfully.";
            break;

        case "MONEY_CREDITED":
            subject = "Money Credited to Your Account";
            message = `INR ${details.amount} has been credited to your account.`;
            break;

        case "MONEY_DEBITED":
            subject = "Money Debited from Your Account";
            message = `INR ${details.amount} has been debited from your account.`;
            break;

        default:
            throw new Error("Invalid email event type");
    }

    const transactionDetails = [
        details.transactionId && `Transaction ID: ${details.transactionId}`,
        details.accountId && `Account ID: ${details.accountId}`,
        details.amount !== undefined && `Amount: INR ${details.amount}`,
        details.balance !== undefined && `Updated Balance: INR ${details.balance}`,
        details.date && `Date: ${details.date}`
    ].filter(Boolean).join("\n");

    const text = `
Hello ${name},

${message}

${transactionDetails}

Thank you,
Backend Ledger Team
`;

    const html = `
    <div style="font-family:Arial,sans-serif;padding:25px;border:1px solid #ddd;border-radius:10px;max-width:550px;margin:auto">

        <h2>Backend Ledger</h2>

        <h3>${subject}</h3>

        <p>Hello ${name},</p>

        <p>${message}</p>

        ${transactionDetails
            ? `<pre style="background:#f4f4f4;padding:15px;border-radius:6px;white-space:pre-wrap">${transactionDetails}</pre>`
            : ""
        }

        <p>Thank you for using Backend Ledger.</p>

        <p>Backend Ledger Team</p>
    </div>
    `;

    return sendEmail(userEmail, subject, text, html);
}

module.exports = {
    sendEmail,
    sendActivityEmail
};
