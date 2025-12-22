module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("orders", "client_id", {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: "client_users",
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("orders", "client_id");
  },
};
