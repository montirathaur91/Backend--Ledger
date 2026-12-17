
require("dotenv").config();

const mongoose = require("mongoose");
const userModel = require("../src/models/user.model");
const accountModel = require("../src/models/account.model");
const transactionModel = require("../src/models/transaction.model");
const ledgerModel = require("../src/models/ledger.model");

async function createSystemUser() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        // Find existing system user
        let systemUser = await userModel
            .findOne({ email: process.env.SYSTEM_USER_EMAIL })
            .select("+systemUser");

        if (!systemUser) {
            systemUser = await userModel.create({
                name: "Backend Ledger System",
                email: process.env.SYSTEM_USER_EMAIL,
                password: process.env.SYSTEM_USER_PASSWORD,
                systemUser: true
            });
        } else if (!systemUser.systemUser) {
            throw new Error("This email belongs to a normal user.");
        }

        // Create system account if it doesn't exist
        let systemAccount = await accountModel.findOne({
            user: systemUser._id
        });

        if (!systemAccount) {
            systemAccount = await accountModel.create({
                user: systemUser._id,
                currency: "INR"
            });
        }

        // Add initial treasury funds only once
        const openingKey = "SYSTEM-OPENING-BALANCE-001";

        const existingOpening = await transactionModel.findOne({
            idempotencyKey: openingKey
        });

        if (!existingOpening) {
            const openingAmount = Number(
                process.env.SYSTEM_INITIAL_BALANCE
            );

            if (!Number.isFinite(openingAmount) || openingAmount <= 0) {
                throw new Error("Invalid SYSTEM_INITIAL_BALANCE");
            }

            const session = await mongoose.startSession();

            try {
                await session.withTransaction(async () => {
                    const transaction = await transactionModel.create([{
                        fromAccount: systemAccount._id,
                        toAccount: systemAccount._id,
                        amount: openingAmount,
                        idempotencyKey: openingKey,
                        status: "COMPLETED"
                    }], { session });

                    await ledgerModel.create([{
                        account: systemAccount._id,
                        amount: openingAmount,
                        transaction: transaction[0]._id,
                        type: "CREDIT"
                    }], { session });
                });
            } finally {
                await session.endSession();
            }
        }

        console.log("System user created/verified successfully");
        console.log("System user ID:", systemUser._id);
        console.log("System account ID:", systemAccount._id);
        console.log(
            "System balance:",
            await systemAccount.getBalance()
        );

    } catch (error) {
        console.error("System user setup failed:", error);
    } finally {
        await mongoose.disconnect();
    }
}

createSystemUser();
