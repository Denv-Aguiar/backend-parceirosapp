'use strict';

/**
 * Adiciona campos de horários e visibilidade na tabela store_settings
 * - opening_hours: JSON com horários de cada dia da semana
 * - auto_open_close_enabled: habilita abertura/fechamento automático
 * - closed_message: mensagem exibida quando a loja está fechada
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('store_settings', 'opening_hours', {
      type: Sequelize.JSON,
      allowNull: true,
      defaultValue: null,
      comment: 'Horários de funcionamento por dia da semana (JSON)',
    });

    await queryInterface.addColumn('store_settings', 'auto_open_close_enabled', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Habilita abertura/fechamento automático baseado nos horários',
    });

    await queryInterface.addColumn('store_settings', 'closed_message', {
      type: Sequelize.TEXT,
      allowNull: true,
      defaultValue: null,
      comment: 'Mensagem exibida quando a loja está fechada',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('store_settings', 'closed_message');
    await queryInterface.removeColumn('store_settings', 'auto_open_close_enabled');
    await queryInterface.removeColumn('store_settings', 'opening_hours');
  },
};

