'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('availability_schedules', {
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
      day_of_week: {
        type: Sequelize.INTEGER,
        allowNull: false,
        comment: '0=Domingo, 1=Segunda, 2=Terca, 3=Quarta, 4=Quinta, 5=Sexta, 6=Sabado',
      },
      start_time: {
        type: Sequelize.TIME,
        allowNull: false,
        comment: 'Horario de inicio (ex: 08:00:00)',
      },
      end_time: {
        type: Sequelize.TIME,
        allowNull: false,
        comment: 'Horario de fim (ex: 18:00:00)',
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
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

    await queryInterface.addIndex('availability_schedules', ['store_id']);
    await queryInterface.addIndex('availability_schedules', ['day_of_week']);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('availability_schedules');
  },
};
