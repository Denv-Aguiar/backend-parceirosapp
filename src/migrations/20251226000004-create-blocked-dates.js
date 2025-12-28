'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('blocked_dates', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      store_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'stores',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
        comment: 'Data bloqueada (formato: YYYY-MM-DD)',
      },
      reason: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Motivo do bloqueio (ex: Feriado, Ferias)',
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    });

    await queryInterface.addIndex('blocked_dates', ['store_id']);
    await queryInterface.addIndex('blocked_dates', ['date']);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('blocked_dates');
  },
};
