module.exports = (sequelize, DataTypes) => {
  const Delivery = sequelize.define(
    "Delivery",
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      store_id: { type: DataTypes.INTEGER, allowNull: false },
      name: { type: DataTypes.STRING, allowNull: false },
      phone: { type: DataTypes.STRING, allowNull: true },
      document: { type: DataTypes.STRING, allowNull: true },
      avatar: { type: DataTypes.STRING, allowNull: true },
      mode: { type: DataTypes.ENUM("Moto", "Bike", "A pé"), allowNull: false, defaultValue: "Moto" },
      fee: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
      status: {
        type: DataTypes.ENUM("online", "offline", "in_route", "inactive"),
        allowNull: false,
        defaultValue: "inactive",
      },
      completed: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      rating: { type: DataTypes.DECIMAL(3, 2), allowNull: true, defaultValue: 0 },
    },
    {
      tableName: "deliveries",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  Delivery.associate = (models) => {
    Delivery.belongsTo(models.Store, { foreignKey: "store_id", as: "store" });
  };

  return Delivery;
};
