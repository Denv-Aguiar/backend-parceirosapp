require("dotenv").config();

module.exports = {
  development: {
    username: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    dialect: "mysql",
    logging: false,
    timezone: "-03:00",
    dialectOptions: {
      charset: "utf8mb4",
      dateStrings: true,
      typeCast: true,
      supportBigNumbers: true,
      decimalNumbers: true,
    },
    define: {
      timestamps: true,
      underscored: true,
      freezeTableName: false,
      charset: "utf8mb4",
      collate: "utf8mb4_unicode_ci",
    },
  }
};
