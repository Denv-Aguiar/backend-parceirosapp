const sequelize = require("../config/database");
const { DataTypes } = require("sequelize");

// Models
const User = require("./User")(sequelize, DataTypes);
const Store = require("./Store")(sequelize, DataTypes);
const ServiceProvider = require("./ServiceProvider")(sequelize, DataTypes);
const Admin = require("./Admin")(sequelize, DataTypes);

const Category = require("./Category")(sequelize, DataTypes);
const Product = require("./Product")(sequelize, DataTypes);

const AddonGroup = require("./AddonGroup")(sequelize, DataTypes);
const AddonItem = require("./AddonItem")(sequelize, DataTypes);
const ClientUser = require("./ClientUser")(sequelize, DataTypes);
const ClientAddress = require("./ClientAddress")(sequelize, DataTypes);

const ProductAddonGroup = require("./ProductAddonGroup")(sequelize, DataTypes);
const Order = require("./Order")(sequelize, DataTypes);
const OrderItem = require("./OrderItem")(sequelize, DataTypes);
const OrderStatusEvent = require("./OrderStatusEvent")(sequelize, DataTypes);
const Promotion = require("./Promotion")(sequelize, DataTypes);
const Delivery = require("./Delivery")(sequelize, DataTypes);
const Banner = require("./Banner")(sequelize, DataTypes);
const StoreSettings = require("./StoreSettings")(sequelize, DataTypes);
const AppSettings = require("./AppSettings")(sequelize, DataTypes);

// Relations
User.hasOne(Store, {
  foreignKey: "user_id",
  as: "store",
  onDelete: "CASCADE",
});
Store.belongsTo(User, { foreignKey: "user_id", as: "user" });

User.hasOne(ServiceProvider, {
  foreignKey: "user_id",
  as: "provider",
  onDelete: "CASCADE",
});
ServiceProvider.belongsTo(User, { foreignKey: "user_id", as: "user" });

Store.hasMany(Category, { foreignKey: "store_id", as: "categories" });
Category.belongsTo(Store, { foreignKey: "store_id", as: "store" });

Category.hasMany(Product, { foreignKey: "category_id", as: "products" });
Product.belongsTo(Category, { foreignKey: "category_id", as: "category" });

Store.hasMany(Product, { foreignKey: "store_id", as: "products" });
Product.belongsTo(Store, { foreignKey: "store_id", as: "store" });

Store.hasMany(AddonGroup, { foreignKey: "store_id", as: "addonGroups" });
AddonGroup.belongsTo(Store, { foreignKey: "store_id", as: "store" });

AddonGroup.hasMany(AddonItem, { foreignKey: "group_id", as: "items" });
AddonItem.belongsTo(AddonGroup, { foreignKey: "group_id", as: "group" });

// N:N Product <-> AddonGroup via product_addon_groups
Product.belongsToMany(AddonGroup, {
  through: ProductAddonGroup,
  as: "addonGroups",
  foreignKey: "product_id",
  otherKey: "addon_group_id",
});

AddonGroup.belongsToMany(Product, {
  through: ProductAddonGroup,
  as: "products",
  foreignKey: "addon_group_id",
  otherKey: "product_id",
});

// Orders
Store.hasMany(Order, { foreignKey: "store_id", as: "orders" });
Order.belongsTo(Store, { foreignKey: "store_id", as: "store" });

Order.hasMany(OrderItem, { foreignKey: "order_id", as: "items" });
OrderItem.belongsTo(Order, { foreignKey: "order_id", as: "order" });

Order.hasMany(OrderStatusEvent, { foreignKey: "order_id", as: "events" });
OrderStatusEvent.belongsTo(Order, { foreignKey: "order_id", as: "order" });

Store.hasMany(Promotion, { foreignKey: "store_id", as: "promotions" });
Promotion.belongsTo(Store, { foreignKey: "store_id", as: "store" });

Store.hasMany(Delivery, { foreignKey: "store_id", as: "deliveries" });
Delivery.belongsTo(Store, { foreignKey: "store_id", as: "store" });

Store.hasOne(StoreSettings, { foreignKey: "store_id", as: "settings" });
StoreSettings.belongsTo(Store, { foreignKey: "store_id", as: "store" });

// Client users relations
ClientUser.hasMany(Order, { foreignKey: "client_id", as: "orders" });
Order.belongsTo(ClientUser, { foreignKey: "client_id", as: "client" });
ClientUser.hasMany(ClientAddress, {
  foreignKey: "client_id",
  as: "addresses",
  onDelete: "CASCADE",
});
ClientAddress.belongsTo(ClientUser, { foreignKey: "client_id", as: "client" });

module.exports = {
  sequelize,
  User,
  Store,
  ServiceProvider,
  Admin,
  Category,
  Product,
  AddonGroup,
  AddonItem,
  ProductAddonGroup,
  Order,
  OrderItem,
  OrderStatusEvent,
  Promotion,
  Delivery,
  ClientUser,
  ClientAddress,
  Banner,
  StoreSettings,
  AppSettings,
};
