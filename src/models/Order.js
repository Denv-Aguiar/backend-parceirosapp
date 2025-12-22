module.exports = (sequelize, DataTypes) => {
  const Order = sequelize.define(
    "Order",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      store_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      code: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      customer_name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      customer_phone: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      client_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      delivery_method: {
        type: DataTypes.ENUM("entrega", "retirada"),
        allowNull: false,
      },
      payment_method: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      address_line: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      total_amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM("novo", "preparando", "a-caminho", "entregue", "cancelado"),
        allowNull: false,
      },
      sla_minutes: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 15,
      },
      eta_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      placed_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      tableName: "orders",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  Order.associate = (models) => {
    Order.belongsTo(models.Store, { foreignKey: "store_id", as: "store" });
    Order.belongsTo(models.ClientUser, { foreignKey: "client_id", as: "client" });
    Order.hasMany(models.OrderItem, { foreignKey: "order_id", as: "items" });
    Order.hasMany(models.OrderStatusEvent, { foreignKey: "order_id", as: "events" });
  };

  return Order;
};
