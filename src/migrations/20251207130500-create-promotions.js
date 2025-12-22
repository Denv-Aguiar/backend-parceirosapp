"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("promotions", {
      id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
      store_id: { type: Sequelize.INTEGER, allowNull: false },
      type: {
        type: Sequelize.ENUM("product_discount", "combo", "flash_sale", "category_discount", "featured"),
        allowNull: false,
      },
      name: { type: Sequelize.STRING, allowNull: false },
      products: { type: Sequelize.JSON, allowNull: true },
      category_id: { type: Sequelize.INTEGER, allowNull: true },
      discount_type: { type: Sequelize.ENUM("percentage", "fixed"), allowNull: true },
      discount_value: { type: Sequelize.DECIMAL(10, 2), allowNull: true },
      combo_price: { type: Sequelize.DECIMAL(10, 2), allowNull: true },
      start_at: { type: Sequelize.DATE, allowNull: true },
      end_at: { type: Sequelize.DATE, allowNull: true },
      days_of_week: { type: Sequelize.JSON, allowNull: true }, // ex: [1..7]
      time_start: { type: Sequelize.STRING, allowNull: true }, // "09:00"
      time_end: { type: Sequelize.STRING, allowNull: true }, // "18:00"
      duration_minutes: { type: Sequelize.INTEGER, allowNull: true }, // flash sale
      active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.addIndex("promotions", ["store_id", "type"]);
    await queryInterface.addIndex("promotions", ["store_id", "active"]);
    await queryInterface.addIndex("promotions", ["store_id", "start_at", "end_at"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("promotions");
  },
};
