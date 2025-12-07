module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("service_providers", "categoria", {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("service_providers", "categoria");
  }
};
