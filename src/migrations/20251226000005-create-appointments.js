'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('appointments', {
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
      client_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'client_users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      service_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'services',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      appointment_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
        comment: 'Data do agendamento (formato: YYYY-MM-DD)',
      },
      appointment_time: {
        type: Sequelize.TIME,
        allowNull: false,
        comment: 'Horario do agendamento (formato: HH:MM:SS)',
      },
      client_name: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      client_phone: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      client_address: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM('pendente', 'confirmado', 'em-andamento', 'concluido', 'cancelado', 'nao-compareceu'),
        allowNull: false,
        defaultValue: 'pendente',
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Observacoes do cliente',
      },
      cancellation_reason: {
        type: Sequelize.TEXT,
        allowNull: true,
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

    await queryInterface.addIndex('appointments', ['store_id']);
    await queryInterface.addIndex('appointments', ['client_id']);
    await queryInterface.addIndex('appointments', ['service_id']);
    await queryInterface.addIndex('appointments', ['appointment_date']);
    await queryInterface.addIndex('appointments', ['status']);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('appointments');
  },
};
