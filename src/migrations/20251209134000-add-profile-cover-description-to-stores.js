'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('stores', 'profile_image', {
      type: Sequelize.STRING,
      allowNull: true,
    });

    await queryInterface.addColumn('stores', 'cover_image', {
      type: Sequelize.STRING,
      allowNull: true,
    });

    await queryInterface.addColumn('stores', 'description', {
      type: Sequelize.TEXT,
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('stores', 'description');
    await queryInterface.removeColumn('stores', 'cover_image');
    await queryInterface.removeColumn('stores', 'profile_image');
  },
};
