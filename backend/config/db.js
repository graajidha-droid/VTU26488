const { Sequelize } = require("sequelize");
const path = require("path");
const fs = require("fs");

let sequelize;
const logDir = path.join(__dirname, "../../logs");
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

const dbUrl = process.env.DATABASE_URL;

if (dbUrl && dbUrl.startsWith("postgres")) {
  console.log("Database: Initializing PostgreSQL connection...");
  sequelize = new Sequelize(dbUrl, {
    dialect: "postgres",
    logging: false, // Prevents console spam, winston logs will handle errors
    dialectOptions: {
      ssl: process.env.NODE_ENV === "production" ? { require: true, rejectUnauthorized: false } : false
    },
    pool: {
      max: 20, // Connection pool limits
      min: 2,
      acquire: 30000,
      idle: 10000
    }
  });
} else {
  console.log("Database: PostgreSQL not configured. Falling back to SQLite for local development...");
  const dbPath = path.join(__dirname, "../database.sqlite");
  sequelize = new Sequelize({
    dialect: "sqlite",
    storage: dbPath,
    logging: false
  });
}

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log("Database: Connection established successfully.");
    // Synchronize models (in production, use migration scripts)
    await sequelize.sync({ alter: true });
    console.log("Database: Schema synchronized.");
  } catch (error) {
    console.error("Database: Unable to connect to the database:", error);
    process.exit(1);
  }
};

module.exports = { sequelize, connectDB };
