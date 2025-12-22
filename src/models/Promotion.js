module.exports = (sequelize, DataTypes) => {
  const Promotion = sequelize.define(
    "Promotion",
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      store_id: { type: DataTypes.INTEGER, allowNull: false },
      type: {
        type: DataTypes.ENUM("product_discount", "combo", "flash_sale", "category_discount", "featured"),
        allowNull: false,
      },
      name: { type: DataTypes.STRING, allowNull: false },
      products: { type: DataTypes.JSON, allowNull: true },
      category_id: { type: DataTypes.INTEGER, allowNull: true },
      discount_type: { type: DataTypes.ENUM("percentage", "fixed"), allowNull: true },
      discount_value: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
      combo_price: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
      start_at: { type: DataTypes.DATE, allowNull: true },
      end_at: { type: DataTypes.DATE, allowNull: true },
      days_of_week: { type: DataTypes.JSON, allowNull: true },
      time_start: { type: DataTypes.STRING, allowNull: true },
      time_end: { type: DataTypes.STRING, allowNull: true },
      duration_minutes: { type: DataTypes.INTEGER, allowNull: true },
      active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    {
      tableName: "promotions",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  Promotion.associate = (models) => {
    Promotion.belongsTo(models.Store, { foreignKey: "store_id", as: "store" });
  };

  return Promotion;
};
