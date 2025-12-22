module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("client_users", "profile_image", {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("client_users", "profile_image");
  },
};

