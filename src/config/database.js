require("dotenv").config();
const { Sequelize } = require("sequelize");

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  {
    host: process.env.DB_HOST,
    dialect: "mysql",
    logging: false,

    timezone: "-03:00", // Horário oficial do Brasil

    dialectOptions: {
      charset: "utf8mb4",
      dateStrings: true,
      typeCast: true,
      supportBigNumbers: true,

      // Configurações modernas para MySQL 8+
      decimalNumbers: true,
    },

    define: {
      timestamps: true,
      underscored: true,
      freezeTableName: false,
      charset: "utf8mb4",
      collate: "utf8mb4_unicode_ci",
    },

    pool: {
      max: 10,
      min: 0,
      acquire: 20000,
      idle: 10000,
    },

    retry: {
      max: 5,
    },
  }
);

module.exports = sequelize;
