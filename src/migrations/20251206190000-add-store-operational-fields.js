'use strict';

/**
 * Adiciona campos operacionais na tabela `stores`
 * - is_online: status de abertura da loja
 * - logo_url / banner_url: ativos visuais
 * - since_year: ano de parceria
 * - rating: nota mÇ­dia exibida no painel
 * - avg_prep_time: tempo mÇ­dio de preparaÇõÇœo em minutos
 * - orders_today / orders_week: mÇ½tricas de pedidos
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('stores', 'is_online', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });

    await queryInterface.addColumn('stores', 'logo_url', {
      type: Sequelize.STRING,
      allowNull: true,
    });

    await queryInterface.addColumn('stores', 'banner_url', {
      type: Sequelize.STRING,
      allowNull: true,
    });

    await queryInterface.addColumn('stores', 'since_year', {
      type: Sequelize.INTEGER,
      allowNull: true,
      defaultValue: 2024,
    });

    await queryInterface.addColumn('stores', 'rating', {
      type: Sequelize.FLOAT,
      allowNull: true,
      defaultValue: 4.8,
    });

    await queryInterface.addColumn('stores', 'avg_prep_time', {
      type: Sequelize.INTEGER,
      allowNull: true,
      defaultValue: 20,
    });

    await queryInterface.addColumn('stores', 'orders_today', {
      type: Sequelize.INTEGER,
      allowNull: true,
      defaultValue: 0,
    });

    await queryInterface.addColumn('stores', 'orders_week', {
      type: Sequelize.INTEGER,
      allowNull: true,
      defaultValue: 0,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('stores', 'orders_week');
    await queryInterface.removeColumn('stores', 'orders_today');
    await queryInterface.removeColumn('stores', 'avg_prep_time');
    await queryInterface.removeColumn('stores', 'rating');
    await queryInterface.removeColumn('stores', 'since_year');
    await queryInterface.removeColumn('stores', 'banner_url');
    await queryInterface.removeColumn('stores', 'logo_url');
    await queryInterface.removeColumn('stores', 'is_online');
  },
};
