"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("pharmacy_products", {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true
      },
      store_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'stores',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      pharmacy_category_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'pharmacy_categories',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      name: {
        type: Sequelize.STRING,
        allowNull: false
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      price: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false
      },
      image: {
        type: Sequelize.STRING,
        allowNull: true
      },
      ean_code: {
        type: Sequelize.STRING,
        allowNull: true
      },
      active_ingredient: {
        type: Sequelize.STRING,
        allowNull: true
      },
      requires_prescription: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      controlled_medication: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      dosage: {
        type: Sequelize.STRING,
        allowNull: true
      },
      manufacturer: {
        type: Sequelize.STRING,
        allowNull: true
      },
      stock_quantity: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      is_available: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP")
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.addIndex("pharmacy_products", ["store_id"]);
    await queryInterface.addIndex("pharmacy_products", ["pharmacy_category_id"]);
    await queryInterface.addIndex("pharmacy_products", ["store_id", "is_active"]);
    await queryInterface.addIndex("pharmacy_products", ["ean_code"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("pharmacy_products");
  },
};
