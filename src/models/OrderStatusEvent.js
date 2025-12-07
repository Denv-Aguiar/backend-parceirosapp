module.exports = (sequelize, DataTypes) => {
  const OrderStatusEvent = sequelize.define(
    "OrderStatusEvent",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      order_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM("novo", "preparando", "a-caminho", "entregue", "cancelado"),
        allowNull: false,
      },
      occurred_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      tableName: "order_status_events",
      timestamps: false,
    }
  );

  OrderStatusEvent.associate = (models) => {
    OrderStatusEvent.belongsTo(models.Order, { foreignKey: "order_id", as: "order" });
  };

  return OrderStatusEvent;
};
